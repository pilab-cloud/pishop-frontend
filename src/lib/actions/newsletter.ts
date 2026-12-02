'use server'

import { getPayload } from 'payload'
import { z } from 'zod'

import config from '@payload-config'

export interface NewsletterFormState {
  success: boolean
  message?: string
}

const emailSchema = z.string().trim().email()

export async function subscribeToNewsletter(
  _prevState: NewsletterFormState,
  formData: FormData,
): Promise<NewsletterFormState> {
  const parsed = emailSchema.safeParse(formData.get('email'))

  if (!parsed.success) {
    return { success: false, message: 'Please enter a valid email address.' }
  }

  const email = parsed.data.toLowerCase()

  try {
    const payload = await getPayload({ config })

    const existing = await payload.find({
      collection: 'newsletter-subscribers',
      where: { email: { equals: email } },
      limit: 1,
    })

    if (existing.docs.length === 0) {
      await payload.create({
        collection: 'newsletter-subscribers',
        data: { email, status: 'subscribed' },
      })
    }

    return { success: true, message: 'Thanks for subscribing! Check your inbox for the coupon.' }
  } catch (error) {
    console.error('Newsletter subscription failed:', error)
    return { success: false, message: 'Subscription failed. Please try again later.' }
  }
}
