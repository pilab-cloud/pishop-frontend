/**
 * Seeds the Payload CMS with the homepage, header, footer, and promotions
 * using real product IDs from pi-shop-api's GraphQL gateway.
 *
 * Run with: NEXT_PUBLIC_GRAPHQL_URL=http://localhost:8091/storefront.graphql bun run scripts/seed-home.ts
 */
import fs from 'fs'
import path from 'path'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:8091/storefront.graphql'
const SEED_MARKER = '[seed-home]'

type Product = { id: string; name: string; slug: string }

async function fetchProducts(limit: number): Promise<Product[]> {
  const res = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: `{ products(pagination: {page: 1, limit: ${limit}}) { id name slug } }`,
    }),
  })
  const json = await res.json()
  if (json.errors) {
    throw new Error(`GraphQL error: ${JSON.stringify(json.errors)}`)
  }
  return json.data.products
}

// Payload's afterChange/afterDelete hooks call Next.js's revalidatePath/revalidateTag,
// which throw when there's no live Next.js request context (always true for this
// standalone script). Passing disableRevalidate through context skips the call.
const skipRevalidate = { disableRevalidate: true }

async function main() {
  const payload = await getPayload({ config })

  // Clean only seed-created media
  const existingMedia = await payload.find({
    collection: 'media',
    where: { alt: { like: SEED_MARKER } },
    limit: 1000,
  })
  for (const doc of existingMedia.docs) {
    await payload.delete({ collection: 'media', id: doc.id, context: skipRevalidate })
  }
  if (existingMedia.docs.length > 0) {
    console.log(`Removed ${existingMedia.docs.length} previously seeded media docs.`)
  }

  const products = await fetchProducts(50)
  if (products.length < 12) {
    throw new Error(`Expected at least 12 products, found ${products.length}.`)
  }
  console.log(`Fetched ${products.length} products from GraphQL API`)

  // Index products by slug for easy lookup
  const bySlug = (slug: string) => products.find((p) => p.slug === slug)
  const byKeyword = (keyword: string, n: number) =>
    products.filter((p) => `${p.slug} ${p.name}`.toLowerCase().includes(keyword)).slice(0, n)

  const uploadFile = async (filePath: string, fileName: string, mimetype: string, altSuffix: string) => {
    const alt = `${SEED_MARKER} ${altSuffix}`
    if (!fs.existsSync(filePath)) {
      console.warn(`  WARNING: ${filePath} not found, skipping`)
      return null
    }
    const data = fs.readFileSync(filePath)
    const doc = await payload.create({
      collection: 'media',
      context: skipRevalidate,
      data: { alt },
      file: { data, mimetype, name: fileName, size: data.length },
    })
    return doc.id
  }

  const uploadMedia = async (fileName: string, altSuffix: string) => {
    const filePath = path.resolve(process.cwd(), 'public/assets/images/products', fileName)
    return uploadFile(filePath, fileName, 'image/jpeg', altSuffix)
  }

  console.log('Uploading media...')
  const heroImages = await Promise.all([
    uploadMedia('1.jpg', 'Hero background 1'),
    uploadMedia('2.jpg', 'Hero background 2'),
    uploadMedia('3.jpg', 'Hero background 3'),
  ])
  const bannerImages = await Promise.all([
    uploadMedia('4.jpg', 'Promo banner 1'),
    uploadMedia('5.jpg', 'Promo banner 2'),
    uploadMedia('6.jpg', 'Promo banner 3'),
  ])
  const logoImages = await Promise.all([
    uploadMedia('7.jpg', 'Brand logo 1'),
    uploadMedia('8.jpg', 'Brand logo 2'),
    uploadMedia('9.jpg', 'Brand logo 3'),
    uploadMedia('10.jpg', 'Brand logo 4'),
  ])
  // Upload the official PiShop brand logo for header/footer
  const logoForGlobals = await uploadFile(
    path.resolve(process.cwd(), 'public/images/pishop-logo.png'),
    'pishop-logo.png',
    'image/png',
    'PiShop logo',
  )
  if (!logoForGlobals) {
    throw new Error('Could not upload the site logo (public/images/pishop-logo.png missing).')
  }

  // ─── HEADER GLOBAL ───
  console.log('Seeding Header global...')
  try {
    await payload.updateGlobal({
      slug: 'header',
      context: skipRevalidate,
      data: {
        logo: logoForGlobals,
        navItems: [
          {
            link: { type: 'custom', url: '/', label: 'Home' },
          },
          {
            link: { type: 'custom', url: '/collections/all', label: 'Shop' },
          },
          {
            link: { type: 'custom', url: '/blog', label: 'Blog' },
          },
          {
            link: { type: 'custom', url: '/about', label: 'About' },
          },
          {
            link: { type: 'custom', url: '/contact', label: 'Contact' },
          },
        ],
        collectionItems: [
          { label: 'Headphones', collection: 'headphones' },
          { label: 'Smartphones', collection: 'smartphones' },
          { label: 'Laptops', collection: 'laptops' },
          { label: 'Watches', collection: 'watches' },
        ],
      },
    })
    console.log('  Header global updated.')
  } catch (err) {
    console.error('  Failed to update Header global:', err)
  }

  // ─── FOOTER GLOBAL ───
  console.log('Seeding Footer global...')
  try {
    await payload.updateGlobal({
      slug: 'footer',
      context: skipRevalidate,
      data: {
        logo: logoForGlobals,
        contactInformation: {
          contactEmail: 'shop@pilab.hu',
          contactPhone: '+36 70 171 2997',
          contactAddress: 'HU 1067 Budapest, Bajza u. 1',
        },
        navItems: [
          { link: { type: 'custom', url: '/', label: 'Home' } },
          { link: { type: 'custom', url: '/about', label: 'About Us' } },
          { link: { type: 'custom', url: '/blog', label: 'Blog' } },
          { link: { type: 'custom', url: '/contact', label: 'Contact Us' } },
          { link: { type: 'custom', url: '/docs', label: 'FAQs' } },
          { link: { type: 'custom', url: '/order-tracking', label: 'Order Tracking' } },
        ],
        copy: `© 2024-${new Date().getFullYear()}, PiShop by Progressive Innovation LAB`,
      },
    })
    console.log('  Footer global updated.')
  } catch (err) {
    console.error('  Failed to update Footer global:', err)
  }

  // ─── HOME PAGE ───
  console.log('Seeding Home page...')
  const existing = await payload.find({
    collection: 'pages',
    where: { slug: { equals: 'home' } },
    limit: 1,
  })
  if (existing.docs.length > 0) {
    console.log('  Deleting existing Home page...')
    await payload.delete({ collection: 'pages', id: existing.docs[0].id, context: skipRevalidate })
  }

  // Product groups picked by keyword so the seed works with any catalog.
  const laptops = byKeyword('laptop', 5)
  const phones = byKeyword('phone', 5).filter((p) => !/headphone|earbud/i.test(p.name))
  const watches = byKeyword('watch', 5)
  const headphones = byKeyword('headphone', 5)
  const consoles = [...byKeyword('console', 3), ...byKeyword('xbox', 2), ...byKeyword('ps5', 2)]
  const cameras = byKeyword('camera', 4)
  const pool = [...headphones, ...phones, ...laptops, ...watches, ...cameras, ...consoles, ...products]
  const uniq = <T extends { id: string }>(xs: T[]) => xs.filter((x, i) => xs.findIndex((y) => y.id === x.id) === i)
  const ids = (xs: Product[]) => xs.map((x) => ({ productId: x.id }))

  await payload.create({
    collection: 'pages',
    context: skipRevalidate,
    data: {
      title: 'Home',
      _status: 'published',
      slug: 'home',
      elements: [
        // 1. Hero Slider
        {
          blockType: 'heroSlider',
          title: 'Hero Slider',
          slides: [
            { product: headphones[0] ?? pool[0], label: 'Headphones', img: heroImages[0] },
            { product: watches[0] ?? pool[1], label: 'Watch', img: heroImages[1] },
            { product: phones[0] ?? pool[2], label: 'Smartphone', img: heroImages[2] },
          ]
            .filter((x) => x.product)
            .map((x) => ({ product: x.product!.id, badgeText: 'Best price:', overrideTitle: x.product!.name, backgroundImage: x.img })),
        },

        // 2. Promo Banners
        {
          blockType: 'promoBanners',
          title: 'Promo Banners',
          banners: [
            { image: bannerImages[0], heading: 'Fly Camera', subheading: 'Hot Product', link: '/collections/cameras' },
            { image: bannerImages[1], heading: laptops[0]?.name ?? 'Laptops', subheading: 'Full-HD Laptop', priceText: 'Best price', ctaText: 'Buy now', link: '/collections/laptops' },
            { image: bannerImages[2], heading: 'Big Summer Sale', subheading: 'Headphones', priceText: 'Up to 45% off', link: '/collections/headphones' },
          ].filter((b) => b.image),
        },

        // 3. Best Proposes
        {
          blockType: 'bestProposes',
          title: 'Best Proposes',
          layout: 'grid',
          tabs: [
            { label: 'Featured' },
            { label: 'On sale' },
            { label: 'Top rate' },
          ],
          primary: {
            productId: (headphones[0] ?? pool[0]).id,
            badgeIcon: 'headphones',
            badgeColor: 'red',
          },
          secondary: [
            { productId: (watches[0] ?? pool[1]).id, badgeIcon: 'watch', badgeColor: 'red' },
            { productId: (phones[0] ?? pool[2]).id, badgeIcon: 'smartphone', badgeColor: 'blue' },
          ],
        },

        // 4. Popular Products
        {
          blockType: 'popularProduct',
          title: 'Popular Product',
          categories: [
            { label: 'Headphones', icon: 'headphones', products: ids(headphones) },
            { label: 'Watches', icon: 'watch', products: ids(watches) },
            { label: 'Smartphones', icon: 'smartphone', products: ids(phones) },
            { label: 'Consoles', icon: 'gamepad', products: ids(consoles) },
            { label: 'Laptops', icon: 'laptop', products: ids(laptops) },
          ].filter((c) => c.products.length > 0),
        },

        // 4b. Featured product (countdown + gallery)
        { blockType: 'featuredProduct', title: 'Featured Product', product: (headphones[0] ?? pool[0]).id },

        // 4c. Hot deals
        {
          blockType: 'hotDealsBlock',
          products: uniq([...consoles, ...headphones, ...pool]).slice(0, 3).map((x) => ({ product: x.id })),
        },

        // 5. Product Slider
        {
          blockType: 'productSlider',
          title: 'Best Sellers',
          subtitle: 'Our most popular products',
          columns: '4',
          showPrice: true,
          products: ids(uniq([...headphones, ...laptops.slice(0, 3), ...watches.slice(0, 2), ...pool]).slice(0, 8)),
        },

        // 5b. Feature / Top review / Popular mini lists
        {
          blockType: 'miniProductList',
          title: 'Mini lists',
          newArrivals: uniq([...watches, ...pool]).slice(0, 3).map((x) => ({ product: x.id })),
          topRated: uniq([...laptops, ...headphones, ...pool]).slice(0, 3).map((x) => ({ product: x.id })),
          bestSellers: uniq([...cameras, ...headphones, ...pool]).slice(0, 3).map((x) => ({ product: x.id })),
        },

        // 6. Brand Logos
        {
          blockType: 'brandLogos',
          title: 'Brand Logos',
          logos: logoImages.filter(Boolean).map((imageId) => ({ image: imageId, link: '/' })),
        },
      ],
    } as never,
  })

  console.log('Home page created successfully.')
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
