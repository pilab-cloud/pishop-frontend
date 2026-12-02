'use server'

import { getPayload } from 'payload'
import { z } from 'zod'

import config from '@payload-config'

export interface ContactFormState {
  success: boolean
  message?: string
  errors?: Record<string, string[]>
}

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please tell us your name'),
  email: z.string().trim().email('Please enter a valid email address'),
  subject: z.string().trim().min(2, 'Please add a subject'),
  message: z.string().trim().min(10, 'Please write at least 10 characters'),
})

export async function submitContactMessage(
  _prevState: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  const parsed = contactSchema.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    subject: formData.get('subject'),
    message: formData.get('message'),
  })

  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.flatten().fieldErrors,
      message: 'Please fix the highlighted fields.',
    }
  }

  try {
    const payload = await getPayload({ config })

    await payload.create({
      collection: 'contact-messages',
      data: {
        ...parsed.data,
        status: 'new',
      },
    })

    return {
      success: true,
      message: 'Thanks! We received your message and will get back to you shortly.',
    }
  } catch (error) {
    console.error('Failed to save contact message:', error)
    return {
      success: false,
      message: 'Sorry, your message could not be sent right now. Please try again later.',
    }
  }
}
