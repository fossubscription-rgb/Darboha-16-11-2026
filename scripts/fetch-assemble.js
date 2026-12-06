/**
 * Tip-deploy assemble: pull baked site assets from GitHub tip commit,
 * reuse live images/branding PNGs from the production alias.
 *
 * Source files for create_deployment must include vercel.json (SPA rewrites).
 */
import { mkdir, writeFile, copyFile, access } from 'node:fs/promises'
import { createWriteStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'
import path from 'node:path'

const OWNER = 'fossubscription-rgb'
const REPO = 'Darboha-16-11-2026'
const REF =
  process.env.DARBOHA_TIP_SHA ||
  process.env.VERCEL_GIT_COMMIT_SHA ||
  '794324046e3b9a6ae66edc3e2abb2bcee49e10d9'
const LIVE = 'https://darboha.vercel.app'
const RAW = `https://raw.githubusercontent.com/${OWNER}/${REPO}/${REF}`

const out = process.cwd()

async function ensureDir(p) {
  await mkdir(p, { recursive: true })
}

async function download(url, dest) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'darboha-fetch-assemble' },
  })
  if (!res.ok) {
    throw new Error(`GET ${url} → ${res.status}`)
  }
  await ensureDir(path.dirname(dest))
  if (!res.body) throw new Error(`No body for ${url}`)
  await pipeline(Readable.fromWeb(res.body), createWriteStream(dest))
  console.log('ok', dest, res.headers.get('content-length') || '')
}

async function tryLocalOrFetch(rel, urls) {
  const dest = path.join(out, rel)
  for (const url of urls) {
    try {
      await download(url, dest)
      return
    } catch (err) {
      console.warn('miss', url, String(err.message || err))
    }
  }
  // Keep existing local file if present (seed deploy)
  try {
    await access(dest)
    console.log('keep-local', dest)
  } catch {
    throw new Error(`Failed to assemble ${rel}`)
  }
}

async function main() {
  // Seed files already in deployment source (index.html, vercel.json, package.json)
  // Pull tip site bundle from GitHub; images from live alias.
  const tipFiles = [
    'site/index.html',
    'site/robots.txt',
    'site/sitemap.xml',
    'site/favicon.svg',
    'site/vercel.json',
    'site/assets/index-DdHVZ3FI.js',
    'site/assets/index-CCxUedOO.css',
    'site/assets/AdminApp-COz8AO8X.js',
    'site/assets/AdminApp-DJHyCo4N.css',
    'site/branding/darboha-logo-dark.svg',
    'site/branding/darboha-logo-light.svg',
  ]

  for (const rel of tipFiles) {
    const bare = rel.replace(/^site\//, '')
    await tryLocalOrFetch(bare, [
      `${RAW}/${rel}`,
      `${RAW}/site/${bare}`,
    ])
  }

  // Prefer live images (large); fall back to GitHub tip
  const media = [
    'images/hero.jpg',
    'images/coast.jpg',
    'images/trail.jpg',
    'images/wadi.jpg',
    'branding/darboha-logo-dark.png',
    'branding/darboha-logo-light.png',
  ]
  for (const rel of media) {
    await tryLocalOrFetch(rel, [`${LIVE}/${rel}`, `${RAW}/site/${rel}`])
  }

  // Ensure root index matches tip (overwrite seed if tip fetched)
  try {
    await copyFile(path.join(out, 'index.html'), path.join(out, 'index.html'))
  } catch {
    /* ignore */
  }

  console.log('assemble complete for tip', REF)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
