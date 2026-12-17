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
  '0c32463b0fdfe75b27c1d39c5dd12e60a0b940df'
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
    'site/googledfabf8858688ea2d.html',
    'site/favicon.svg',
    'site/favicon.ico',
    'site/favicon.png',
    'site/favicon-48.png',
    'site/favicon-96.png',
    'site/favicon-192.png',
    'site/apple-touch-icon.png',
    'site/vercel.json',
    'site/assets/index-Bw7xuNbp.js',
    'site/assets/index-BwHU2GL3.css',
    'site/assets/AdminApp-CzuU6We3.js',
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

  // Flatten tip site/ into deploy root (index, assets, branding, robots, sitemap).
  const flatten = [
    ['site/index.html', 'index.html'],
    ['site/robots.txt', 'robots.txt'],
    ['site/sitemap.xml', 'sitemap.xml'],
    ['site/googledfabf8858688ea2d.html', 'googledfabf8858688ea2d.html'],
    ['site/favicon.svg', 'favicon.svg'],
    ['site/favicon.ico', 'favicon.ico'],
    ['site/favicon.png', 'favicon.png'],
    ['site/favicon-48.png', 'favicon-48.png'],
    ['site/favicon-96.png', 'favicon-96.png'],
    ['site/favicon-192.png', 'favicon-192.png'],
    ['site/apple-touch-icon.png', 'apple-touch-icon.png'],
    ['site/vercel.json', 'vercel.json'],
    ['site/assets/index-Bw7xuNbp.js', 'assets/index-Bw7xuNbp.js'],
    ['site/assets/index-BwHU2GL3.css', 'assets/index-BwHU2GL3.css'],
    ['site/assets/AdminApp-CzuU6We3.js', 'assets/AdminApp-CzuU6We3.js'],
    ['site/assets/AdminApp-DJHyCo4N.css', 'assets/AdminApp-DJHyCo4N.css'],
    ['site/branding/darboha-logo-dark.svg', 'branding/darboha-logo-dark.svg'],
    ['site/branding/darboha-logo-light.svg', 'branding/darboha-logo-light.svg'],
  ]
  for (const [fromRel, toRel] of flatten) {
    const from = path.join(out, fromRel)
    const to = path.join(out, toRel)
    try {
      await access(from)
      await ensureDir(path.dirname(to))
      await copyFile(from, to)
      console.log('flatten', fromRel, '->', toRel)
    } catch {
      // also try bare path (tryLocalOrFetch wrote without site/ prefix)
      const bare = path.join(out, fromRel.replace(/^site\//, ''))
      try {
        await access(bare)
        await ensureDir(path.dirname(to))
        await copyFile(bare, to)
        console.log('flatten-bare', bare, '->', toRel)
      } catch (err) {
        console.warn('flatten-miss', fromRel, String(err.message || err))
      }
    }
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
