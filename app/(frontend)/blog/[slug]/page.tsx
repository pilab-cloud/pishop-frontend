import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { cache } from 'react'

import config from '@/payload.config'
import type { Post } from '@/payload-types'
import RichText from '@/components/RichText'
import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import { FancyTitle } from '@/components/fancy-title'

export const dynamic = 'force-dynamic'
export const revalidate = 0

const baseUrl = process.env.SITE_BASE_URL || 'https://shop.pilab.hu'

type PostPageProps = {
  params: Promise<{ slug: string }>
}

const getPostBySlug = cache(async (slug: string): Promise<Post | null> => {
  const payload = await getPayload({ config })

  const result = await payload.find({
    collection: 'posts',
    limit: 1,
    where: {
      slug: { equals: slug },
      _status: { equals: 'published' },
    },
  })

  return result.docs[0] || null
})

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const { slug } = await params
  const post = await getPostBySlug(slug)

  if (!post) {
    return { title: 'Post not found' }
  }

  const heroImage =
    post.heroImage && typeof post.heroImage === 'object' ? post.heroImage : null

  return {
    title: post.meta?.title || post.title,
    description: post.meta?.description || undefined,
    alternates: {
      canonical: `${baseUrl}/blog/${post.slug}`,
    },
    openGraph: {
      title: post.meta?.title || post.title,
      description: post.meta?.description || undefined,
      url: `${baseUrl}/blog/${post.slug}`,
      siteName: 'ShopPi',
      type: 'article',
      images: heroImage?.url ? [{ url: heroImage.url }] : undefined,
    },
  }
}

export default async function BlogPostPage({ params }: PostPageProps) {
  const { slug } = await params
  const post = await getPostBySlug(slug)

  if (!post) {
    notFound()
  }

  const heroImage =
    post.heroImage && typeof post.heroImage === 'object' ? post.heroImage : null

  return (
    <>
      <BreadcrumbBar
        segments={[
          { name: 'Blog', href: '/blog' },
          { name: post.title, href: `/blog/${post.slug}` },
        ]}
      />
      <article className="mx-auto max-w-[900px] px-5 py-10">
        <header className="mb-8">
          <h1 className="text-3xl font-bold md:text-4xl">
            <FancyTitle label={post.title} />
          </h1>
          {post.publishedAt && (
            <time
              dateTime={post.publishedAt}
              className="mt-3 block text-sm text-muted-foreground"
            >
              {new Date(post.publishedAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </time>
          )}
          {post.populatedAuthors && post.populatedAuthors.length > 0 && (
            <p className="mt-1 text-sm text-muted-foreground">
              by {post.populatedAuthors.map((author) => author.name).filter(Boolean).join(', ')}
            </p>
          )}
        </header>

        {heroImage?.url && (
          <div className="mb-8 aspect-video overflow-hidden">
            <Image
              src={heroImage.url}
              alt={heroImage.alt || post.title}
              width={1200}
              height={675}
              className="h-full w-full object-cover"
              priority
            />
          </div>
        )}

        {post.content && <RichText data={post.content} enableGutter={false} />}
      </article>
    </>
  )
}
