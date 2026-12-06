'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, Facebook, Instagram, Mail, Twitter } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import { Button } from '../ui/button'
import { FloatingLabelInput } from '../ui/floating-label-input'

import { SocialButton } from './SocialButton'
import { handleSignup, handleSocialSignup } from './auth-handlers'
import { signupSchema, type SignupFormData } from './auth-schemas'

export const SignupForm = () => {
  const [showPassword, setShowPassword] = useState(false)

  const form = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  return (
    <div className="p-6 space-y-4">
      <div className="text-center mb-6">
        <h3 className="font-heading text-2xl font-bold text-foreground">Create Account</h3>
        <p className="text-sm text-muted-foreground mt-1">Join us today</p>
      </div>

      {/* Social Signup Buttons */}
      <div className="flex items-center justify-center gap-3">
        <SocialButton
          variant="signup"
          icon={
            <div className="w-5 h-5 bg-destructive rounded-full flex items-center justify-center text-white text-xs font-bold">
              G
            </div>
          }
          label="Sign up with Google"
          onClick={() => handleSocialSignup('google')}
        />
        <SocialButton
          variant="signup"
          icon={<Facebook className="w-5 h-5 text-foreground" />}
          label="Sign up with Facebook"
          onClick={() => handleSocialSignup('facebook')}
        />
        <SocialButton
          variant="signup"
          icon={<Twitter className="w-5 h-5 text-muted-foreground" />}
          label="Sign up with X (Twitter)"
          onClick={() => handleSocialSignup('twitter')}
        />
        <SocialButton
          variant="signup"
          icon={<Instagram className="w-5 h-5 text-muted-foreground" />}
          label="Sign up with Instagram"
          onClick={() => handleSocialSignup('instagram')}
        />
      </div>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">Or sign up with email</span>
        </div>
      </div>

      {/* Quick Signup Form */}
      <form onSubmit={form.handleSubmit(handleSignup)} className="space-y-4">
        <div className="space-y-1">
          <FloatingLabelInput
            id="signup-email"
            type="email"
            label="Email Address"
            placeholder="Enter your email address"
            icon={<Mail size={18} />}
            {...form.register('email')}
          />
          {form.formState.errors.email && (
            <p className="text-sm text-destructive" role="alert">
              {form.formState.errors.email.message}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <FloatingLabelInput
            id="signup-password"
            type={showPassword ? 'text' : 'password'}
            label="Create Password"
            placeholder="Create a strong password"
            icon={showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            onIconClick={() => setShowPassword(!showPassword)}
            {...form.register('password')}
          />
          {form.formState.errors.password && (
            <p className="text-sm text-destructive" role="alert">
              {form.formState.errors.password.message}
            </p>
          )}
        </div>

        <Button type="submit" size="pill" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Creating account...' : 'Continue with Email'}
        </Button>
      </form>

      <p className="text-xs text-muted-foreground text-center mt-4">
        By signing up, you agree to our{' '}
        <Link
          href="/terms"
          className="text-foreground underline underline-offset-4 hover:text-muted-foreground"
        >
          Terms of Service
        </Link>{' '}
        and{' '}
        <Link
          href="/privacy"
          className="text-foreground underline underline-offset-4 hover:text-muted-foreground"
        >
          Privacy Policy
        </Link>
      </p>
    </div>
  )
}
