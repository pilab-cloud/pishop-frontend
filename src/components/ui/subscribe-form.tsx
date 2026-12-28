'use client'

import { useActionState, useEffect, useRef } from 'react'
import { FancyTitle } from '../fancy-title'
import { Input } from './input'
import { subscribeToNewsletter, type NewsletterFormState } from '@/lib/actions/newsletter'
import { track } from '@/lib/analytics'

const initialState: NewsletterFormState = { success: false }

/**
 * Footer newsletter signup. Stores the address in Payload
 * (`newsletter-subscribers`) through a server action.
 */
export const SubscribeForm = () => {
  const [state, formAction, pending] = useActionState(subscribeToNewsletter, initialState)
  const prevStateRef = useRef<NewsletterFormState>(initialState)

  useEffect(() => {
    if (state !== prevStateRef.current) {
      prevStateRef.current = state
      if (state.success) {
        track({
          name: 'generate_lead',
          params: { lead_type: 'newsletter', form_location: 'footer' },
        })
      }
    }
  }, [state])

  return (
    <form action={formAction} className="w-full bg-dana-darker text-dana-on-dark">
      <div className="mx-auto px-4 md:px-12 py-8 max-w-[1280px]">
        <div className="flex flex-col lg:flex-row gap-5 justify-center content-center">
          <div className="font-medium uppercase my-auto">
            <button
              type="submit"
              disabled={pending}
              className="underline text-primary cursor-pointer"
            >
              Subscribe
            </button>{' '}
            to newsletter
          </div>
          <div className="my-auto">
            and receive{' '}
            <span className="italic">
              <FancyTitle label="$20" />
            </span>{' '}
            coupon for first shopping
          </div>

          <div className="flex-1">
            <div className="flex gap-2">
              <Input
                type="email"
                name="email"
                id="newsletter-email"
                placeholder="Email address"
                aria-label="Email address"
                required
                variant="dark"
              />
              <button
                type="submit"
                disabled={pending}
                className="shrink-0 bg-primary px-4 font-heading text-sm font-bold uppercase text-primary-foreground transition-colors hover:bg-brand-600 disabled:opacity-60"
              >
                {pending ? '...' : 'Join'}
              </button>
            </div>
            {state.message && (
              <p
                className={`mt-2 text-xs ${state.success ? 'text-success' : 'text-destructive'}`}
                role="status"
              >
                {state.message}
              </p>
            )}
          </div>
        </div>
      </div>
    </form>
  )
}
