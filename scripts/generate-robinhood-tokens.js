/* eslint-disable */
// Generates a bundled Robinhood (chainId 4663) token list + local token icons.
//
// Source: Robinhood chain Blockscout explorer public API (no key / no registration).
//   https://robinhoodchain.blockscout.com/api/v2/tokens?type=ERC-20
// Tokens are returned ranked by holders / fiat value, so the top N are the meaningful,
// tradeable ones (the long tail is spam memecoins).
//
// Outputs:
//   public/robinhood.tokenlist.json            — Uniswap token-list schema, no logoURI (icons come from getTokenLogoURI)
//   public/images/robinhood/<lowercase>.png    — one square PNG (<=128px) per token that has an icon
//
// Re-run:  node scripts/generate-robinhood-tokens.js [maxTokens]
const https = require('https')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { execFile } = require('child_process')
const { promisify } = require('util')
const execFileP = promisify(execFile)

const CHAIN_ID = 4663
const MAX_TOKENS = parseInt(process.argv[2] || '500', 10)
const CONCURRENCY = 16
const DL_TIMEOUT = 8000
const REPO = path.resolve(__dirname, '..')
const IMG_DIR = path.join(REPO, 'public/images/robinhood')
const LIST_PATH = path.join(REPO, 'public/robinhood.tokenlist.json')

// Mirror src/lib/hooks/useTokenList/fetchTokenList.ts isCompatibleToken so the generated
// list passes the interface's normalizer AND the official @uniswap/token-lists schema.
const ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/
const ZERO = '0x0000000000000000000000000000000000000000'
const NAME_PATTERN = /^[ \w.'+\-%/À-ÖØ-öø-ÿ:&[\]()]+$/
const SYMBOL_PATTERN = /^[a-zA-Z0-9+\-%/$.]+$/

function compatible(t) {
  return (
    typeof t.address === 'string' &&
    ADDRESS_PATTERN.test(t.address) &&
    t.address.toLowerCase() !== ZERO &&
    Number.isInteger(t.decimals) &&
    t.decimals >= 0 &&
    t.decimals <= 255 &&
    typeof t.name === 'string' &&
    t.name.length >= 1 &&
    t.name.length <= 40 &&
    NAME_PATTERN.test(t.name) &&
    typeof t.symbol === 'string' &&
    t.symbol.length >= 1 &&
    t.symbol.length <= 20 &&
    SYMBOL_PATTERN.test(t.symbol)
  )
}

function getText(url, redirects = 3) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { accept: 'application/json' } }, (r) => {
      if ([301, 302, 307, 308].includes(r.statusCode) && r.headers.location && redirects > 0) {
        r.resume()
        return resolve(getText(new URL(r.headers.location, url).toString(), redirects - 1))
      }
      let d = ''
      r.on('data', (c) => (d += c))
      r.on('end', () => resolve(d))
    })
    req.on('error', reject)
    req.setTimeout(20000, () => req.destroy(new Error('timeout')))
  })
}

function download(url, dest, redirects = 4) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'user-agent': 'Mozilla/5.0', accept: 'image/*' } }, (r) => {
      if ([301, 302, 307, 308].includes(r.statusCode) && r.headers.location && redirects > 0) {
        r.resume()
        return resolve(download(new URL(r.headers.location, url).toString(), dest, redirects - 1))
      }
      if (r.statusCode !== 200) {
        r.resume()
        return reject(new Error('HTTP ' + r.statusCode))
      }
      const out = fs.createWriteStream(dest)
      r.pipe(out)
      out.on('finish', () => out.close(() => resolve()))
      out.on('error', reject)
    })
    req.on('error', reject)
    req.setTimeout(DL_TIMEOUT, () => req.destroy(new Error('timeout')))
  })
}

async function fetchTokens() {
  let url = `https://robinhoodchain.blockscout.com/api/v2/tokens?type=ERC-20`
  const all = []
  while (url && all.length < MAX_TOKENS) {
    const j = JSON.parse(await getText(url))
    for (const t of j.items || []) {
      all.push({
        address: t.address || t.address_hash,
        symbol: t.symbol,
        name: t.name,
        decimals: t.decimals != null ? parseInt(t.decimals, 10) : NaN,
        icon: t.icon_url || null,
      })
    }
    const np = j.next_page_params
    url = np
      ? `https://robinhoodchain.blockscout.com/api/v2/tokens?type=ERC-20&` +
        Object.entries(np)
          .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
          .join('&')
      : null
  }
  return all.slice(0, MAX_TOKENS)
}

async function toPng(srcFile, destPng) {
  // Raster formats via sips; SVG via qlmanage. Cap the longest side at 128px. Async so
  // conversions never block the download event loop.
  try {
    await execFileP('sips', ['-s', 'format', 'png', '-Z', '128', srcFile, '--out', destPng], { timeout: 15000 })
    return true
  } catch (_) {}
  try {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ql-'))
    await execFileP('qlmanage', ['-t', '-s', '128', '-o', tmpDir, srcFile], { timeout: 15000 })
    const produced = fs.readdirSync(tmpDir).find((f) => f.endsWith('.png'))
    if (produced) {
      fs.copyFileSync(path.join(tmpDir, produced), destPng)
      fs.rmSync(tmpDir, { recursive: true, force: true })
      return true
    }
    fs.rmSync(tmpDir, { recursive: true, force: true })
  } catch (_) {}
  return false
}

async function processIcon(t) {
  const addr = t.address.toLowerCase()
  const destPng = path.join(IMG_DIR, `${addr}.png`)
  if (fs.existsSync(destPng)) return true // resume: skip already-downloaded icons
  const tmp = path.join(os.tmpdir(), `rh-${addr}`)
  try {
    await download(t.icon, tmp)
    const ok = await toPng(tmp, destPng)
    fs.existsSync(tmp) && fs.unlinkSync(tmp)
    return ok
  } catch (e) {
    fs.existsSync(tmp) && fs.unlinkSync(tmp)
    return false
  }
}

async function pool(items, worker, size) {
  let i = 0
  let ok = 0
  let done = 0
  const runners = Array.from({ length: size }, async () => {
    while (i < items.length) {
      const idx = i++
      if (await worker(items[idx], idx)) ok++
      done++
      if (done % 25 === 0 || done === items.length) {
        console.log(`  processed ${done}/${items.length} (icons ok: ${ok})`)
      }
    }
  })
  await Promise.all(runners)
  return ok
}

;(async () => {
  fs.mkdirSync(IMG_DIR, { recursive: true })
  console.log(`Fetching up to ${MAX_TOKENS} tokens from Robinhood Blockscout...`)
  const raw = await fetchTokens()
  const tokens = raw.filter(compatible)
  console.log(`Fetched ${raw.length}, ${tokens.length} schema-compatible.`)

  console.log('Downloading + converting icons...')
  const withIcon = tokens.filter((t) => t.icon)
  await pool(withIcon, processIcon, CONCURRENCY)

  // De-dup by lowercase address, keep first (highest ranked).
  const seen = new Set()
  const listTokens = []
  for (const t of tokens) {
    const key = t.address.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    listTokens.push({ chainId: CHAIN_ID, address: t.address, name: t.name, symbol: t.symbol, decimals: t.decimals })
  }

  const list = {
    name: 'Robinhood',
    timestamp: new Date().toISOString(),
    version: { major: 1, minor: 0, patch: 0 },
    tags: {},
    keywords: ['robinhood', 'default'],
    tokens: listTokens,
  }
  fs.writeFileSync(LIST_PATH, JSON.stringify(list, null, 2) + '\n')
  const iconCount = fs.readdirSync(IMG_DIR).filter((f) => f.endsWith('.png')).length
  console.log(`\nWrote ${LIST_PATH} with ${listTokens.length} tokens.`)
  console.log(`Icons in ${path.relative(REPO, IMG_DIR)}: ${iconCount}`)
})().catch((e) => {
  console.error('\nFAILED:', e)
  process.exit(1)
})
