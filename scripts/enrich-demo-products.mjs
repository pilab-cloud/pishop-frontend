/**
 * Dev-only: fills empty descriptions and images on faker-generated products
 * so the local storefront has something to render. Idempotent; never
 * overwrites a product that already has a description / images.
 *
 * Run: node scripts/enrich-demo-products.mjs
 * Env: MONGO_URI (default mongodb://localhost:27017), MONGO_DB (default pishop),
 *      MEILI_HOST (default http://localhost:7700), MEILI_KEY (default dev-master-key)
 */
import { createRequire } from 'node:module'

// `mongodb` is a transitive dependency (via @payloadcms/db-mongodb -> mongoose), so resolve it through there.
const require = createRequire(import.meta.url)
const viaMongoose = createRequire(createRequire(require.resolve('@payloadcms/db-mongodb')).resolve('mongoose'))
const { MongoClient } = viaMongoose('mongodb')

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017'
const MONGO_DB = process.env.MONGO_DB || 'pishop'
const MEILI_HOST = process.env.MEILI_HOST || 'http://localhost:7700'
const MEILI_KEY = process.env.MEILI_KEY || 'dev-master-key'

const IMAGES = Array.from({ length: 12 }, (_, i) => `/assets/images/products/${i + 1}.jpg`)

const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

const KINDS = [
  ['headphone', 'Over-ear sound with active noise reduction, a comfortable padded headband and up to 30 hours of battery life.'],
  ['earbud', 'Compact true-wireless earbuds with crisp sound, a pocket-sized charging case and sweat resistance.'],
  ['watch', 'A smartwatch that tracks workouts, heart rate and sleep, with notifications on a bright always-on display.'],
  ['phone', 'A fast, modern smartphone with a sharp display, a capable camera system and all-day battery life.'],
  ['laptop', 'A thin and light laptop for work and play, with a fast SSD, a vivid display and a full-day battery.'],
  ['tablet', 'A slim tablet with a high-resolution display, quad speakers and enough power for work and entertainment.'],
  ['camera', 'A versatile camera with fast autofocus, 4K video and a rugged body built for travel.'],
  ['console', 'A gaming console with fast loading, smooth 4K gameplay and a large library of titles.'],
  ['controller', 'An ergonomic wireless controller with responsive triggers and long battery life.'],
  ['speaker', 'A portable speaker with deep bass, 360° sound and a water-resistant body.'],
  ['keyboard', 'A low-profile keyboard with quiet keys, multi-device pairing and a long-lasting battery.'],
  ['mouse', 'A precise ergonomic mouse with a high-DPI sensor and customizable buttons.'],
  ['monitor', 'A color-accurate monitor with a slim-bezel design, adjustable stand and low-blue-light mode.'],
]

const describe = (name) => {
  const lower = name.toLowerCase()
  const kind = KINDS.find(([k]) => lower.includes(k))
  const blurb = kind ? kind[1] : 'A quality piece of tech, tested and ready to use.'
  return `${name}. ${blurb} Includes a 12-month warranty and free returns within 14 days.`
}

const prop = (displayName, value, order, group = 'General', unit) => ({
  value, type: 'string', ...(unit ? { unit } : {}), isSearchable: false, isFilterable: false,
  isSortable: false, isRequired: false, source: 'product', displayName, group, order,
})

const specsFor = (name, id) => {
  const h = hash(String(id))
  const lower = name.toLowerCase()
  const specs = {
    warranty: prop('Warranty', '12 months', 90, 'Service'),
    returns: prop('Returns', '14 days', 91, 'Service'),
  }
  if (/phone|galaxy s|iphone|pixel/.test(lower)) {
    specs.display = prop('Display', ['6.1"', '6.4"', '6.7"'][h % 3] + ' OLED', 1)
    specs.storage = prop('Storage', ['128 GB', '256 GB', '512 GB'][h % 3], 2)
    specs.battery = prop('Battery', ['4000', '4500', '5000'][h % 3], 3, 'General', 'mAh')
    specs.connectivity = prop('Connectivity', '5G, Wi-Fi 6E, Bluetooth 5.3, NFC', 4)
  } else if (/watch/.test(lower)) {
    specs.display = prop('Display', 'AMOLED', 1)
    specs.battery = prop('Battery life', ['24', '36', '48'][h % 3], 2, 'General', 'hours')
    specs.waterResistance = prop('Water resistance', '5 ATM', 3)
    specs.connectivity = prop('Connectivity', 'Bluetooth 5.3, Wi-Fi, GPS', 4)
  } else if (/headphone|earbud|buds|airpods|speaker/.test(lower)) {
    specs.connectivity = prop('Connectivity', 'Bluetooth 5.3', 1)
    specs.battery = prop('Battery life', ['20', '30', '40'][h % 3], 2, 'General', 'hours')
    specs.noiseCancelling = prop('Noise cancelling', h % 2 === 0 ? 'Active' : 'Passive', 3)
  } else if (/laptop|macbook|notebook/.test(lower)) {
    specs.processor = prop('Processor', ['8-core', '10-core', '12-core'][h % 3] + ' CPU', 1)
    specs.memory = prop('Memory', ['8 GB', '16 GB', '32 GB'][h % 3], 2)
    specs.storage = prop('Storage', ['256 GB', '512 GB', '1 TB'][h % 3] + ' SSD', 3)
  } else {
    specs.condition = prop('Condition', 'New', 1)
  }
  return specs
}

const client = new MongoClient(MONGO_URI)
await client.connect()
const products = client.db(MONGO_DB).collection('products')

const meiliDocs = []
let updated = 0
for await (const p of products.find({})) {
  const set = {}
  if (!p.description) set.description = describe(p.name)
  if (!p.images || p.images.length === 0) {
    const start = hash(String(p._id))
    set.images = [0, 1, 2].map((i) => ({
      url: IMAGES[(start + i) % IMAGES.length],
      altText: p.name,
      isThumbnail: i === 0,
      width: 800,
      height: 800,
    }))
  }
  if (!p.ownProperties || Object.keys(p.ownProperties).length === 0) {
    set.ownProperties = specsFor(p.name, p._id)
  }
  if (Object.keys(set).length === 0) continue
  await products.updateOne({ _id: p._id }, { $set: set })
  updated++
  const { ownProperties: _o, ...searchable } = set
  if (Object.keys(searchable).length > 0) meiliDocs.push({ id: p._id, ...searchable })
}
await client.close()
console.log(`Updated ${updated} products in Mongo`)

if (meiliDocs.length > 0) {
  const res = await fetch(`${MEILI_HOST}/indexes/products/documents`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${MEILI_KEY}` },
    body: JSON.stringify(meiliDocs),
  })
  console.log(`Meilisearch partial update: HTTP ${res.status}`)
}
