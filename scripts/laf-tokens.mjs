#!/usr/bin/env node
/**
 * Design-system guard (docs/design-system.md).
 *
 *   node scripts/laf-tokens.mjs          check: exit 1 when forbidden styles are found
 *   node scripts/laf-tokens.mjs --fix    rewrite the mechanical cases to tokens, then check
 *
 * Add `laf-ignore` in a comment on the same line to exempt it (e.g. third-party brand icons).
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const ROOT = new URL('..', import.meta.url).pathname
const DIRS = ['src', 'app']
const SKIP = [
  /\(payload\)/,
  /src\/blocks\/Code\//,
  /opengraph-image/,
  /\.d\.ts$/,
  /payload-types/,
  /src\/(fields|collections|plugins|access|hooks|globals|utilities|heros|search|Header|Footer|providers|store|types|lib|api)\//,
  /\/AdminBar\//,
  /\/BeforeDashboard\//,
  /\/BeforeLogin\//,
]
const GRAY = '(?:gray|neutral|zinc|slate|stone)'
const B = '(?<![\\w-])' // class-token boundary (a variant prefix like `hover:` is fine)
const E = '(?![\\w-])'

const surface = (n) =>
  ({ 50: 'muted', 100: 'muted', 200: 'muted', 300: 'border', 400: 'border', 500: 'dana-gray', 600: 'dana-gray', 700: 'dana-gray', 800: 'dana-dark', 900: 'dana-dark', 950: 'dana-darker' })[n]
const text = (n) =>
  ({ 50: 'dana-on-dark', 100: 'dana-on-dark', 200: 'dana-on-dark', 300: 'dana-on-dark', 400: 'muted-foreground', 500: 'muted-foreground', 600: 'muted-foreground', 700: 'foreground', 800: 'foreground', 900: 'foreground', 950: 'foreground' })[n]
const line = (n) =>
  ({ 50: 'border', 100: 'border', 200: 'border', 300: 'border', 400: 'input', 500: 'input', 600: 'dana-gray', 700: 'dana-gray', 800: 'dana-gray', 900: 'dana-gray' })[n]

/** [regex, replacer] pairs applied in order. */
const RULES = [
  // legacy helper classes
  [new RegExp(`${B}page-gray-950${E}`, 'g'), () => 'bg-dana-darker text-dana-on-dark'],
  [new RegExp(`${B}page-gray-(?:900|800)${E}`, 'g'), () => 'bg-dana-dark text-dana-on-dark'],
  [new RegExp(`${B}page-gray-600${E}`, 'g'), () => 'bg-dana-gray text-dana-on-dark'],
  [new RegExp(`${B}products-font${E}`, 'g'), () => 'font-sans'],
  [new RegExp(`${B}breadcrumb-bg${E}`, 'g'), () => 'bg-dana-light-gray'],
  // grey scale
  [new RegExp(`${B}(bg|from|to|via)-${GRAY}-(\\d+)${E}`, 'g'), (m, p, n) => (surface(+n) ? `${p}-${surface(+n)}` : m)],
  [new RegExp(`${B}text-${GRAY}-(\\d+)${E}`, 'g'), (m, n) => (text(+n) ? `text-${text(+n)}` : m)],
  [new RegExp(`${B}(border|divide|ring|outline)-${GRAY}-(\\d+)${E}`, 'g'), (m, p, n) => (line(+n) ? `${p}-${line(+n)}` : m)],
  // gold
  [new RegExp(`${B}(bg|border|ring)-yellow-[3-5]00${E}`, 'g'), (m, p) => `${p}-primary`],
  [new RegExp(`${B}text-yellow-[3-5]00${E}`, 'g'), () => 'text-primary'],
  [new RegExp(`${B}(bg|border|text)-yellow-[6-7]00${E}`, 'g'), (m, p) => (p === 'text' ? 'text-foreground' : `${p}-brand-600`)],
  // blue chips / buttons -> dark CTA
  [new RegExp(`${B}bg-blue-[5-6]00${E}`, 'g'), () => 'bg-cta'],
  [new RegExp(`${B}bg-blue-[7-9]00${E}`, 'g'), () => 'bg-cta-hover'],
  [new RegExp(`${B}border-blue-[5-9]00${E}`, 'g'), () => 'border-cta'],
  [new RegExp(`${B}text-blue-[5-9]00${E}`, 'g'), () => 'text-foreground'],
  // status
  [new RegExp(`${B}(bg|border|text)-red-[4-9]00${E}`, 'g'), (m, p) => `${p}-destructive`],
  [new RegExp(`${B}text-red-[1-3]00${E}`, 'g'), () => 'text-destructive'],
  [new RegExp(`${B}(bg|border)-red-(?:50|100|200)${E}`, 'g'), (m, p) => `${p}-destructive/10`],
  [new RegExp(`${B}text-green-[4-9]00${E}`, 'g'), () => 'text-success'],
  [new RegExp(`${B}bg-green-[5-9]00${E}`, 'g'), () => 'bg-success'],
  [new RegExp(`${B}(bg|border)-green-(?:50|100|200)${E}`, 'g'), (m, p) => `${p}-success/10`],
  // raw brand hex
  [new RegExp(`${B}(bg|border|text|from|to|ring)-\\[#f5c615\\]${E}`, 'gi'), (m, p) => `${p}-primary`],
  [new RegExp(`${B}text-\\[#212121\\]${E}`, 'gi'), () => 'text-foreground'],
  [new RegExp(`${B}(bg|border)-\\[#(?:212121|1e1e1e|1a1a1a)\\]${E}`, 'gi'), (m, p) => `${p}-dana-dark`],
  [new RegExp(`${B}(bg|border)-\\[#141414\\]${E}`, 'gi'), (m, p) => `${p}-dana-darker`],
  [new RegExp(`${B}(bg|border)-\\[#(?:333|333333)\\]${E}`, 'gi'), (m, p) => `${p}-dana-gray`],
  // pure black/white surfaces used as controls
  [new RegExp(`${B}bg-black${E}(?!/)`, 'g'), () => 'bg-cta'],
  // radius: scale is none / sm / full
  [new RegExp(`${B}rounded-(t|b|l|r|tl|tr|bl|br|s|e|ss|se|es|ee)?-?(?:md|lg|xl|2xl|3xl)${E}`, 'g'), (m, d) => (d ? `rounded-${d}-none` : 'rounded-none')],
  [new RegExp(`${B}rounded(?![-\\w\\[])`, 'g'), () => 'rounded-sm'],
  // elevation: one popover shadow
  [new RegExp(`${B}shadow-(?:md|lg|xl|2xl)${E}`, 'g'), () => 'shadow-popover'],
]

const CHECKS = [
  ['palette colour', new RegExp(`${B}(?:bg|text|border|ring|from|to|via|divide|outline|fill|stroke)-(?:${GRAY}|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\\d{2,3}${E}`)],
  ['raw hex colour', new RegExp(`${B}(?:bg|text|border|ring|from|to|via|fill|stroke)-\\[#[0-9a-fA-F]{3,8}\\]`)],
  ['legacy class', new RegExp(`${B}(?:page-gray-\\d+|products-font|breadcrumb-bg|footer-links)${E}`)],
  ['off-scale radius', new RegExp(`${B}rounded(?:-[a-z]{1,2})?(?:-(?:md|lg|xl|2xl|3xl))?${E}(?<!rounded-none)(?<!rounded-sm)(?<!rounded-full)(?<!rounded-xs)`)],
  ['off-scale shadow', new RegExp(`${B}shadow(?:-(?:sm|md|lg|xl|2xl|inner))?${E}`)],
]

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) {
      if (name === 'node_modules' || name.startsWith('.')) continue
      yield* walk(p)
    } else if (/\.(tsx|jsx)$/.test(name)) yield p
  }
}

const fix = process.argv.includes('--fix')
let changed = 0
const problems = []

for (const dir of DIRS) {
  for (const file of walk(join(ROOT, dir))) {
    const rel = relative(ROOT, file)
    if (SKIP.some((re) => re.test(rel))) continue
    const original = readFileSync(file, 'utf8')
    let lines = original.split('\n')
    if (fix) {
      lines = lines.map((l) => (l.includes('laf-ignore') ? l : RULES.reduce((acc, [re, fn]) => acc.replace(re, fn), l)))
      const out = lines.join('\n')
      if (out !== original) {
        writeFileSync(file, out)
        changed++
      }
    }
    lines.forEach((l, i) => {
      if (l.includes('laf-ignore')) return
      for (const [label, re] of CHECKS) {
        const m = l.match(re)
        if (m) problems.push(`${rel}:${i + 1}  ${label}: ${m[0]}`)
      }
    })
  }
}

if (fix) console.log(`rewrote ${changed} file(s)`)
if (problems.length) {
  console.log(problems.join('\n'))
  console.log(`\n${problems.length} design-system violation(s)`)
  process.exit(1)
}
console.log('design-system check passed')
