// storage-adapter-import-placeholder
import { mongooseAdapter } from '@payloadcms/db-mongodb' // database-adapter-import
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp' // sharp-import
import { fileURLToPath } from 'url'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { PromotionalContent } from './collections/PromotionalContent'
import { Users } from './collections/Users'
import { ContactMessages } from './collections/ContactMessages'
import { NewsletterSubscribers } from './collections/NewsletterSubscribers'
import { defaultLexical } from './fields/defaultLexical'
import { Footer } from './Footer/config'
import { Header } from './Header/config'
import { Promotions } from './Promotions/config'
import { plugins } from './plugins'
import { getServerSideURL } from './utilities/getURL'
import { BestSellersBlock } from './blocks/BestSellersBlock/config'
import { HotDealsBlock } from './blocks/HotDealsBlock/config'
import { ProductShowcaseBlock } from './blocks/ProductShowcaseBlock/config'
import { PromotionalBannerBlock } from './blocks/PromotionalBannerBlock/config'
import { FeaturedProductsBlock } from './blocks/FeaturedProductsBlock/config'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    components: {
      // The `BeforeLogin` component renders a message that you see while logging into your admin panel.
      // Feel free to delete this at any time. Simply remove the line below.
      beforeLogin: ['@/components/BeforeLogin'],
      // The `BeforeDashboard` component renders the 'welcome' block that you see after logging into your admin panel.
      // Feel free to delete this at any time. Simply remove the line below.
      beforeDashboard: ['@/components/BeforeDashboard'],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    user: Users.slug,
    livePreview: {
      breakpoints: [
        {
          label: 'Mobile',
          name: 'mobile',
          width: 375,
          height: 667,
        },
        {
          label: 'Tablet',
          name: 'tablet',
          width: 768,
          height: 1024,
        },
        {
          label: 'Desktop',
          name: 'desktop',
          width: 1440,
          height: 900,
        },
      ],
    },
  },
  // This config helps us configure global or default features that the other editors can inherit
  editor: defaultLexical,
  // database-adapter-config-start
  db: mongooseAdapter({
    url: process.env.DATABASE_URI || '',
  }),
  // database-adapter-config-end
  collections: [Pages, Posts, Media, Users, PromotionalContent, ContactMessages, NewsletterSubscribers],
  cors: [getServerSideURL()].filter(Boolean),
  blocks: [
    BestSellersBlock,
    HotDealsBlock,
    ProductShowcaseBlock,
    PromotionalBannerBlock,
    FeaturedProductsBlock,
  ],
  globals: [Header, Footer, Promotions],
  plugins: [
    ...plugins,
    // storage-adapter-placeholder
  ],
  secret: process.env.PAYLOAD_SECRET || '',
  auth: {
    jwtOrder: ['Bearer', 'cookie', 'JWT'],
  },
  sharp,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  // jobs: {
  //   access: {
  //     run: ({ req }: { req: PayloadRequest }): boolean => {
  //       // Allow logged in users to execute this endpoint (default)
  //       if (req.user) return true;

  //       // If there is no logged in user, then check
  //       // for the Vercel Cron secret to be present as an
  //       // Authorization header:
  //       const authHeader = req.headers.get("authorization");
  //       return authHeader === `Bearer ${process.env.CRON_SECRET}`;
  //     },
  //   },
  //   tasks: [],
  // },
})
