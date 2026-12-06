'use client'

import { Lock, Mail } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button } from './ui/button'
import { Checkbox } from './ui/checkbox'
import { FloatingLabelInput } from './ui/floating-label-input'
import { Label } from './ui/label'

interface ILoginForm {
  email: string
  password: string
}

export const LoginPopover = () => {
  const { t } = useTranslation('layout')
  const { register } = useForm<ILoginForm>()

  return (
    <form>
      <div className="flex flex-col gap-5">
        <h3 className="text-xl">My account</h3>

        <FloatingLabelInput
          id="email"
          type="email"
          label={t('login.email')}
          placeholder={t('login.emailPlaceholder')}
          icon={<Mail size={18} />}
          {...register('email')}
        />
        <FloatingLabelInput
          id="password"
          type="password"
          label={t('login.password')}
          placeholder={t('login.passwordPlaceholder')}
          icon={<Lock size={18} />}
          {...register('password')}
        />

        <div className="flex items-center gap-3">
          <Checkbox id="remember-me" />
          <Label htmlFor="remember-me">{t('login.remember')}</Label>
        </div>

        <Button type="submit">{t('login.submit')}</Button>
      </div>
    </form>
  )
}
