'use server'

import { getPayload } from 'payload'
import { z } from 'zod'

import config from '@payload-config'
import { getT } from '@/i18n/server'

export interface ContactFormState {
  success: boolean
  message?: string
  errors?: Record<string, string[]>
  submittedAt?: number
}

export async function submitContactMessage(
  _prevState: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  const { t } = await getT('contact')

  const contactSchema = z.object({
    name: z.string().trim().min(2, t('form.errors.nameMin')),
    email: z.string().trim().email(t('form.errors.emailInvalid')),
    subject: z.string().trim().min(2, t('form.errors.subjectMin')),
    message: z.string().trim().min(10, t('form.errors.messageMin')),
  })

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
      message: t('form.errorFixFields'),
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
      message: t('form.successMessage'),
      submittedAt: Date.now(),
    }
  } catch (error) {
    console.error('Failed to save contact message:', error)
    return {
      success: false,
      message: t('form.errorGeneric'),
    }
  }
}
