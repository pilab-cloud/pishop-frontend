'use client'

import { Eye, EyeOff, Facebook, Mail } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Button } from '../ui/button'
import { Checkbox } from '../ui/checkbox'
import { FloatingLabelInput } from '../ui/floating-label-input'
import { Label } from '../ui/label'

import { track } from '@/lib/analytics'
import type { AuthUser } from '@/lib/client'
import { SocialButton } from './SocialButton'
import { loginSchema, type LoginFormData } from './auth-schemas'
import { handleLogin, handleSocialLogin } from './auth-handlers'

interface LoginFormProps {
  onSuccess?: (user: AuthUser) => void
}

export const LoginForm = ({ onSuccess }: LoginFormProps) => {
  const [showPassword, setShowPassword] = useState(false)

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  })

  const onSubmit = async (data: LoginFormData) => {
    const result = await handleLogin(data)
    if (result.success && result.user) {
      track({ name: 'login', params: { method: 'email' } })
      onSuccess?.(result.user)
    } else {
      form.setError('root', { message: result.message || 'Login failed' })
    }
  }

  return (
    <div className="p-6 space-y-4">
      <div className="text-center mb-6">
        <h3 className="font-heading text-2xl font-bold text-foreground">Welcome Back</h3>
        <p className="text-sm text-muted-foreground mt-1">Sign in to your account</p>
      </div>

      {/* Social Login Buttons */}
      <div className="flex items-center justify-center gap-3">
        <SocialButton
          icon={
            <div className="w-5 h-5 bg-destructive rounded-full flex items-center justify-center text-white text-xs font-bold">
              G
            </div>
          }
          label="Continue with Google"
          onClick={() => handleSocialLogin('google')}
        />
        <SocialButton
          icon={
            <div className="w-5 h-5 bg-cta rounded-full flex items-center justify-center text-white text-xs">
              
            </div>
          }
          label="Continue with Apple"
          onClick={() => handleSocialLogin('apple')}
        />
        <SocialButton
          icon={<Facebook className="w-5 h-5 text-foreground" />}
          label="Continue with Facebook"
          onClick={() => handleSocialLogin('facebook')}
        />
      </div>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">Or continue with email</span>
        </div>
      </div>

      {/* Login Form */}
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1">
          <FloatingLabelInput
            id="login-email"
            type="email"
            label="Email or Username"
            placeholder="Enter your email or username"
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
          <div className="relative">
            <FloatingLabelInput
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              label="Password"
              placeholder="Enter your password"
              icon={showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              onIconClick={() => setShowPassword(!showPassword)}
              {...form.register('password')}
            />
          </div>
          {form.formState.errors.password && (
            <p className="text-sm text-destructive" role="alert">
              {form.formState.errors.password.message}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Checkbox id="remember" {...form.register('rememberMe')} />
            <Label htmlFor="remember" className="text-sm font-normal text-foreground">
              Remember me
            </Label>
          </div>
          <Link
            href="/forgot-password"
            className="text-sm text-foreground underline underline-offset-4 hover:text-muted-foreground"
          >
            Forgot password?
          </Link>
        </div>

        {form.formState.errors.root && (
          <p className="text-sm text-destructive text-center" role="alert">
            {form.formState.errors.root.message}
          </p>
        )}

        <Button type="submit" size="pill" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Signing in...' : 'Sign In'}
        </Button>
      </form>
    </div>
  )
}
