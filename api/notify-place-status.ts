/**
 * Server-only place status alerts via Resend.
 * From: Darboha <onboarding@resend.dev> until a custom domain is verified.
 * Key: RESEND_API_KEY (Vercel env) — never expose to the browser.
 */
export const config = { runtime: 'edge' }

const FROM = 'Darboha <onboarding@resend.dev>'

type AlertKind = 'awaiting_safety' | 'ready'

type Body = {
  kind?: AlertKind
  placeId?: string
  nameEn?: string
  nameAr?: string
}

type AdminSettings = {
  hse_email?: string
  ceo_email?: string
  cfo_email?: string
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'access-control-allow-headers':
        'content-type, x-admin-session, authorization',
      'access-control-allow-methods': 'POST, OPTIONS',
    },
  })
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function uniqueEmails(list: string[]): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  for (const raw of list) {
    const email = raw.trim().toLowerCase()
    if (!email || !isEmail(email) || seen.has(email)) continue
    // Skip placeholder seeds until CEO sets real addresses.
    if (email.endsWith('@example.com')) continue
    seen.add(email)
    out.push(email)
  }
  return out
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return json({ ok: true })
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  const resendKey = process.env.RESEND_API_KEY
  const supabaseUrl =
    process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || ''
  const supabaseAnon =
    process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || ''

  if (!resendKey) {
    return json(
      {
        error: 'RESEND_API_KEY is not configured on the server',
        hint: 'Set it in Vercel project env (encrypted). Do not bake into Vite.',
      },
      503,
    )
  }
  if (!supabaseUrl || !supabaseAnon) {
    return json({ error: 'Supabase env missing on server' }, 503)
  }

  const session = req.headers.get('x-admin-session')?.trim()
  if (!session) {
    return json({ error: 'Unauthorized' }, 401)
  }

  let body: Body
  try {
    body = (await req.json()) as Body
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }

  const kind = body.kind
  if (kind !== 'awaiting_safety' && kind !== 'ready') {
    return json({ error: 'kind must be awaiting_safety or ready' }, 400)
  }
  const placeId = (body.placeId || '').trim()
  const nameEn = (body.nameEn || '').trim() || 'Untitled place'
  const nameAr = (body.nameAr || '').trim()
  if (!placeId) {
    return json({ error: 'placeId required' }, 400)
  }

  const settingsRes = await fetch(
    `${supabaseUrl}/rest/v1/admin_settings?id=eq.default&select=hse_email,ceo_email,cfo_email`,
    {
      headers: {
        apikey: supabaseAnon,
        Authorization: `Bearer ${supabaseAnon}`,
        'x-admin-session': session,
        Accept: 'application/json',
      },
    },
  )
  if (!settingsRes.ok) {
    const detail = await settingsRes.text()
    return json(
      {
        error: 'Could not load admin_settings (need admin session)',
        detail: detail.slice(0, 300),
      },
      settingsRes.status === 401 || settingsRes.status === 403 ? 401 : 502,
    )
  }
  const rows = (await settingsRes.json()) as AdminSettings[]
  const settings = rows[0]
  if (!settings) {
    return json({ error: 'admin_settings row missing' }, 500)
  }

  const to =
    kind === 'awaiting_safety'
      ? uniqueEmails([settings.hse_email || ''])
      : uniqueEmails([settings.ceo_email || '', settings.cfo_email || ''])

  if (to.length === 0) {
    return json({
      ok: true,
      skipped: true,
      reason:
        'No real recipient emails configured (placeholders like @example.com are ignored). CEO: Team & access → Alert emails.',
    })
  }

  const subject =
    kind === 'awaiting_safety'
      ? `[Darboha] Awaiting safety: ${nameEn}`
      : `[Darboha] Ready for publish: ${nameEn}`

  const who =
    kind === 'awaiting_safety'
      ? 'Health & Safety review'
      : 'CEO + CFO awareness (Ready)'

  const html = `
    <div style="font-family:system-ui,sans-serif;line-height:1.5;color:#264653">
      <p><strong>Darboha</strong> place status update</p>
      <p>
        <strong>${escapeHtml(nameEn)}</strong>
        ${nameAr ? `<br/><span dir="rtl">${escapeHtml(nameAr)}</span>` : ''}
      </p>
      <p>Status → <strong>${kind === 'awaiting_safety' ? 'Awaiting safety' : 'Ready'}</strong> (${who})</p>
      <p style="font-size:13px;color:#5a6b66">Place id: ${escapeHtml(placeId)}</p>
      <p style="font-size:12px;color:#8a9691">
        Sent from <code>onboarding@resend.dev</code> until a custom domain is verified.
        Until then Resend only delivers to the Resend account owner email.
      </p>
    </div>
  `

  const text = [
    `Darboha place status update`,
    `${nameEn}${nameAr ? ` / ${nameAr}` : ''}`,
    `Status → ${kind === 'awaiting_safety' ? 'Awaiting safety' : 'Ready'} (${who})`,
    `Place id: ${placeId}`,
  ].join('\n')

  const sendRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: FROM,
      to,
      subject,
      html,
      text,
    }),
  })

  const sendBody = await sendRes.json().catch(() => ({}))
  if (!sendRes.ok) {
    return json(
      {
        error: 'Resend send failed',
        status: sendRes.status,
        detail: sendBody,
        note:
          'With From onboarding@resend.dev, Resend only allows the account-owner email as recipient until you verify a domain.',
      },
      502,
    )
  }

  return json({ ok: true, id: (sendBody as { id?: string }).id, toCount: to.length })
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
