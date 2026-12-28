/**
 * Seeds the Payload CMS with the homepage, header, footer, and promotions
 * using real product IDs from pi-shop-api's GraphQL gateway, aligned with
 * the hierarchical category tree (Laptops > Business Laptops / Ultrabooks /
 * Workstations / Gaming Laptops / Chromebooks; Headphones > Over-Ear;
 * Smartphones; Smart Watches; Cameras).
 *
 * Run with:
 *   bun --env-file=.env.local scripts/seed-home.ts
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'node:url'
import { getPayload } from 'payload'
import config from '../src/payload.config'

const GRAPHQL_URL =
  process.env.GRAPHQL_UPSTREAM_URL ||
  process.env.NEXT_PUBLIC_GRAPHQL_URL ||
  'http://localhost:18085/storefront.graphql'
const SEED_MARKER = '[seed-home]'

type Product = { id: string; name: string; slug: string }

async function gqlQuery<T>(query: string): Promise<T> {
  const res = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  })
  const json = await res.json()
  if (json.errors) {
    throw new Error(`GraphQL error: ${JSON.stringify(json.errors)}`)
  }
  return json.data as T
}

async function fetchProducts(limit: number): Promise<Product[]> {
  const data = await gqlQuery<{ products: Product[] }>(
    `{ products(filter: { isActive: true }, pagination: { page: 1, limit: ${limit} }) { id name slug } }`,
  )
  return data.products || []
}

async function fetchCategoryProducts(category: string, limit: number): Promise<Product[]> {
  const data = await gqlQuery<{ products: Product[] }>(
    `{ products(filter: { category: ${JSON.stringify(category)}, isActive: true }, pagination: { page: 1, limit: ${limit} }) { id name slug } }`,
  )
  return data.products || []
}

// Payload's afterChange/afterDelete hooks call Next.js's revalidatePath/revalidateTag,
// which throw when there's no live Next.js request context (always true for this
// standalone script). Passing disableRevalidate through context skips the call.
const skipRevalidate = { disableRevalidate: true }

export const ORGANIZED_HEADER_COLLECTIONS = [
  { label: 'Laptops', collection: 'laptops' },
  { label: 'Business Laptops', collection: 'business-laptops' },
  { label: 'Ultrabooks', collection: 'ultrabooks' },
  { label: 'Workstations', collection: 'workstations' },
  { label: 'Headphones', collection: 'headphones' },
  { label: 'Smart Watches', collection: 'smart-watches' },
]

export const ORGANIZED_HOMEPAGE_SECTIONS = [
  {
    sectionType: 'categoryShowcase' as const,
    title: 'Business Laptops',
    subtitle: 'ThinkPad, Latitude, EliteBook & ProBook',
    collection: 'business-laptops',
    isEnabled: true,
    sortOrder: 1,
  },
  {
    sectionType: 'categoryShowcase' as const,
    title: 'Ultrabooks',
    subtitle: 'MacBook, XPS, X1 Carbon, Yoga & Surface',
    collection: 'ultrabooks',
    isEnabled: true,
    sortOrder: 2,
  },
  {
    sectionType: 'categoryShowcase' as const,
    title: 'Workstations',
    subtitle: 'Precision, ZBook & ThinkPad P-series',
    collection: 'workstations',
    isEnabled: true,
    sortOrder: 3,
  },
  {
    sectionType: 'categoryShowcase' as const,
    title: 'Gaming Laptops',
    subtitle: 'ROG, Legion, Omen & Alienware',
    collection: 'gaming-laptops',
    isEnabled: true,
    sortOrder: 4,
  },
  {
    sectionType: 'categoryShowcase' as const,
    title: 'Headphones',
    subtitle: 'Over-ear wireless and studio audio',
    collection: 'headphones',
    isEnabled: true,
    sortOrder: 5,
  },
  {
    sectionType: 'categoryShowcase' as const,
    title: 'Smart Watches & Phones',
    subtitle: 'Wearables, smartphones & cameras',
    collection: 'smart-watches',
    isEnabled: true,
    sortOrder: 6,
  },
]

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

  const [
    products,
    businessLaptops,
    ultrabooks,
    workstations,
    gamingLaptops,
    headphones,
    phones,
    watches,
    cameras,
  ] = await Promise.all([
    fetchProducts(50),
    fetchCategoryProducts('business-laptops', 8),
    fetchCategoryProducts('ultrabooks', 8),
    fetchCategoryProducts('workstations', 8),
    fetchCategoryProducts('gaming-laptops', 8),
    fetchCategoryProducts('headphones', 8),
    fetchCategoryProducts('smartphones', 8),
    fetchCategoryProducts('smart-watches', 8),
    fetchCategoryProducts('cameras', 8),
  ])

  const laptops = [...businessLaptops, ...ultrabooks, ...workstations, ...gamingLaptops]
  if (products.length < 4 && laptops.length < 4) {
    throw new Error(`Expected active products from ${GRAPHQL_URL}, found ${products.length}.`)
  }
  console.log(
    `Fetched catalog samples: business=${businessLaptops.length} ultrabooks=${ultrabooks.length} workstations=${workstations.length} gaming=${gamingLaptops.length} headphones=${headphones.length} smartphones=${phones.length} watches=${watches.length} cameras=${cameras.length}`,
  )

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
  await payload.updateGlobal({
    slug: 'header',
    context: skipRevalidate,
    data: {
      logo: logoForGlobals,
      navItems: [
        { link: { type: 'custom', url: '/', label: 'Home' } },
        { link: { type: 'custom', url: '/collections/all', label: 'Shop' } },
        { link: { type: 'custom', url: '/collections/laptops', label: 'Laptops' } },
        { link: { type: 'custom', url: '/blog', label: 'Blog' } },
        { link: { type: 'custom', url: '/about', label: 'About' } },
        { link: { type: 'custom', url: '/contact', label: 'Contact' } },
      ],
      collectionItems: ORGANIZED_HEADER_COLLECTIONS,
    },
  })
  console.log('  Header global updated.')

  // ─── FOOTER GLOBAL ───
  console.log('Seeding Footer global...')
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
        { link: { type: 'custom', url: '/collections/laptops', label: 'Laptops' } },
        { link: { type: 'custom', url: '/about', label: 'About Us' } },
        { link: { type: 'custom', url: '/blog', label: 'Blog' } },
        { link: { type: 'custom', url: '/contact', label: 'Contact Us' } },
        { link: { type: 'custom', url: '/order-tracking', label: 'Order Tracking' } },
      ],
      copy: `© 2024-${new Date().getFullYear()}, PiShop by Progressive Innovation LAB`,
    },
  })
  console.log('  Footer global updated.')

  // ─── PROMOTIONS GLOBAL ───
  console.log('Seeding Promotions global...')
  await payload.updateGlobal({
    slug: 'promotions',
    context: skipRevalidate,
    data: {
      homepageSections: ORGANIZED_HOMEPAGE_SECTIONS,
    },
  })
  console.log('  Promotions global updated.')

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

  const pool = [...businessLaptops, ...ultrabooks, ...workstations, ...gamingLaptops, ...headphones, ...phones, ...watches, ...cameras, ...products]
  const uniq = <T extends { id: string }>(xs: T[]) => xs.filter((x, i) => xs.findIndex((y) => y.id === x.id) === i)
  const ids = (xs: Product[]) => xs.slice(0, 8).map((x) => ({ productId: x.id }))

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
            { product: ultrabooks[0] ?? businessLaptops[0] ?? pool[0], img: heroImages[0] },
            { product: workstations[0] ?? gamingLaptops[0] ?? pool[1], img: heroImages[1] },
            { product: headphones[0] ?? phones[0] ?? pool[2], img: heroImages[2] },
          ]
            .filter((x) => x.product)
            .map((x) => ({
              product: x.product!.id,
              badgeText: 'Best price:',
              overrideTitle: x.product!.name,
              backgroundImage: x.img,
            })),
        },

        // 2. Promo Banners
        {
          blockType: 'promoBanners',
          title: 'Promo Banners',
          banners: [
            {
              image: bannerImages[0],
              heading: 'Business Laptops',
              subheading: 'ThinkPad · Latitude · EliteBook',
              priceText: '2-year warranty',
              ctaText: 'Browse now',
              link: '/collections/business-laptops',
            },
            {
              image: bannerImages[1],
              heading: 'Ultrabooks & Workstations',
              subheading: 'MacBook · XPS · ZBook · Precision',
              priceText: 'Refurbished deals',
              ctaText: 'Shop now',
              link: '/collections/ultrabooks',
            },
            {
              image: bannerImages[2],
              heading: 'Audio & Wearables',
              subheading: 'Over-Ear Headphones & Smart Watches',
              priceText: 'In stock',
              ctaText: 'Explore',
              link: '/collections/headphones',
            },
          ].filter((b) => b.image),
        },

        // 3. Best Proposes
        {
          blockType: 'bestProposes',
          title: 'Best Proposes',
          layout: 'grid',
          tabs: [{ label: 'Featured' }, { label: 'On sale' }, { label: 'Top rate' }],
          primary: {
            productId: (ultrabooks[0] ?? businessLaptops[0] ?? pool[0]).id,
            badgeIcon: 'laptop',
            badgeColor: 'red',
          },
          secondary: [
            { productId: (workstations[0] ?? pool[1]).id, badgeIcon: 'laptop', badgeColor: 'blue' },
            { productId: (headphones[0] ?? pool[2]).id, badgeIcon: 'headphones', badgeColor: 'green' },
          ],
        },

        // 4. Popular Products (aligned with our organized category tree)
        {
          blockType: 'popularProduct',
          title: 'Popular Product',
          categories: [
            { label: 'Business Laptops', icon: 'laptop', products: ids(businessLaptops) },
            { label: 'Ultrabooks', icon: 'laptop', products: ids(ultrabooks) },
            { label: 'Workstations', icon: 'tv', products: ids(workstations) },
            { label: 'Gaming Laptops', icon: 'gamepad', products: ids(gamingLaptops) },
            { label: 'Headphones', icon: 'headphones', products: ids(headphones) },
            { label: 'Smart Watches', icon: 'watch', products: ids(watches) },
          ].filter((c) => c.products.length > 0),
        },

        // 4b. Featured product
        {
          blockType: 'featuredProduct',
          title: 'Featured Product',
          product: (workstations[0] ?? businessLaptops[0] ?? pool[0]).id,
        },

        // 4c. Hot deals
        {
          blockType: 'hotDealsBlock',
          products: uniq([...gamingLaptops, ...ultrabooks, ...headphones, ...pool])
            .slice(0, 3)
            .map((x) => ({ product: x.id })),
        },

        // 5. Product Slider
        {
          blockType: 'productSlider',
          title: 'Best Sellers',
          subtitle: 'Our most popular refurbished laptops & accessories',
          columns: '4',
          showPrice: true,
          products: ids(
            uniq([
              ...businessLaptops.slice(0, 3),
              ...ultrabooks.slice(0, 2),
              ...workstations.slice(0, 1),
              ...headphones.slice(0, 1),
              ...watches.slice(0, 1),
              ...pool,
            ]).slice(0, 8),
          ),
        },

        // 5b. Mini lists
        {
          blockType: 'miniProductList',
          title: 'Mini lists',
          newArrivals: uniq([...ultrabooks, ...businessLaptops, ...pool])
            .slice(0, 3)
            .map((x) => ({ product: x.id })),
          topRated: uniq([...workstations, ...gamingLaptops, ...pool])
            .slice(0, 3)
            .map((x) => ({ product: x.id })),
          bestSellers: uniq([...headphones, ...phones, ...cameras, ...pool])
            .slice(0, 3)
            .map((x) => ({ product: x.id })),
        },

        // 6. Brand Logos
        {
          blockType: 'brandLogos',
          title: 'Brand Logos',
          logos: logoImages.filter(Boolean).map((imageId) => ({ image: imageId, link: '/collections/laptops' })),
        },
      ],
    } as never,
  })

  console.log('Home page created successfully.')
  process.exit(0)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
