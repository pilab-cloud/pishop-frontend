'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { CheckCircle2, Loader2, Send } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { FloatingLabelInput, FloatingTextarea } from '@/components/ui/floating-label-input'
import { track } from '@/lib/analytics'
import { cn } from '@/lib/utils'
import { submitContactMessage, type ContactFormState } from './actions'

const initialState: ContactFormState = {
  success: false,
  errors: {},
}

const TOPIC_KEYS = ['order', 'warranty', 'advice', 'b2b', 'other'] as const

export function ContactForm() {
  const { t } = useTranslation('contact')
  const [state, formAction, pending] = useActionState(submitContactMessage, initialState)
  const [selectedTopic, setSelectedTopic] = useState<string>('')
  const [subjectValue, setSubjectValue] = useState<string>('')
  const [dismissedSuccess, setDismissedSuccess] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const prevSubmittedAtRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (state.success && state.submittedAt && state.submittedAt !== prevSubmittedAtRef.current) {
      prevSubmittedAtRef.current = state.submittedAt
      setDismissedSuccess(false)
      formRef.current?.reset()
      setSelectedTopic('')
      setSubjectValue('')
      track({
        name: 'generate_lead',
        params: { lead_type: 'contact', form_location: 'contact_page' },
      })
    }
  }, [state])

  const errors = state.errors || {}

  if (state.success && !dismissedSuccess) {
    return (
      <div
        role="status"
        className="flex flex-col items-start gap-4 border border-success/40 bg-success/10 p-6 sm:p-8"
      >
        <div className="flex items-center gap-3 text-success">
          <CheckCircle2 className="size-6 shrink-0" aria-hidden="true" />
          <h3 className="font-heading text-lg font-bold uppercase tracking-wide text-foreground">
            {t('form.successTitle')}
          </h3>
        </div>
        <p className="text-sm leading-relaxed text-foreground">{state.message}</p>
        <Button
          type="button"
          variant="outline"
          onClick={() => setDismissedSuccess(true)}
          className="rounded-full"
        >
          {t('form.sendAnother')}
        </Button>
      </div>
    )
  }

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-6" method="POST" noValidate>
      {/* Quick topic selector pills */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {t('form.topicLabel')}
        </span>
        <div className="flex flex-wrap gap-2">
          {TOPIC_KEYS.map((key) => {
            const label = t(`form.topics.${key}`)
            const isSelected = selectedTopic === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setSelectedTopic(key)
                  setSubjectValue(label)
                }}
                aria-pressed={isSelected}
                className={cn(
                  'inline-flex items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  isSelected
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-muted text-foreground hover:border-cta',
                )}
              >
                {label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Name + Email */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <FloatingLabelInput
            type="text"
            label={t('form.nameLabel')}
            required
            name="name"
            autoComplete="name"
            aria-invalid={Boolean(errors.name?.length)}
            aria-describedby={errors.name?.length ? 'contact-name-error' : undefined}
          />
          {errors.name?.[0] && (
            <p id="contact-name-error" className="text-xs text-destructive">
              {errors.name[0]}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <FloatingLabelInput
            type="email"
            label={t('form.emailLabel')}
            required
            name="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email?.length)}
            aria-describedby={errors.email?.length ? 'contact-email-error' : undefined}
          />
          {errors.email?.[0] && (
            <p id="contact-email-error" className="text-xs text-destructive">
              {errors.email[0]}
            </p>
          )}
        </div>
      </div>

      {/* Subject */}
      <div className="flex flex-col gap-1.5">
        <FloatingLabelInput
          type="text"
          label={t('form.subjectLabel')}
          required
          name="subject"
          value={subjectValue}
          onChange={(e) => {
            setSubjectValue(e.target.value)
            if (selectedTopic) setSelectedTopic('')
          }}
          className="w-full"
          aria-invalid={Boolean(errors.subject?.length)}
          aria-describedby={errors.subject?.length ? 'contact-subject-error' : undefined}
        />
        {errors.subject?.[0] && (
          <p id="contact-subject-error" className="text-xs text-destructive">
            {errors.subject[0]}
          </p>
        )}
      </div>

      {/* Message */}
      <div className="flex flex-col gap-1.5">
        <FloatingTextarea
          label={t('form.messageLabel')}
          required
          name="message"
          className="w-full"
          rows={6}
          aria-invalid={Boolean(errors.message?.length)}
          aria-describedby={errors.message?.length ? 'contact-message-error' : 'contact-message-hint'}
        />
        {errors.message?.[0] ? (
          <p id="contact-message-error" className="text-xs text-destructive">
            {errors.message[0]}
          </p>
        ) : (
          <p id="contact-message-hint" className="text-xs text-muted-foreground">
            {t('form.messageHint')}
          </p>
        )}
      </div>

      {!state.success && state.message && (
        <div
          role="alert"
          className="border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {state.message}
        </div>
      )}

      <div className="flex items-center justify-end pt-1">
        <Button
          type="submit"
          disabled={pending}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-cta px-7 font-heading text-xs font-bold uppercase tracking-wide text-cta-foreground transition-colors hover:bg-cta-hover"
        >
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>{t('form.submitting')}</span>
            </>
          ) : (
            <>
              <Send className="size-4" aria-hidden="true" />
              <span>{t('form.submit')}</span>
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
