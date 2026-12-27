'use client'

import { useEffect, useState } from 'react'
import { User } from 'lucide-react'
import { AnimatedPopover } from '../ui/animated-popover'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs'
import { useAuthStore } from '@/store/auth-store'
import { LoginForm } from './LoginForm'
import { SignupForm } from './SignupForm'
import { handleLogout } from './auth-handlers'

export const AuthSectionTop = ({ compact = false }: { compact?: boolean }) => {
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login')
  const [open, setOpen] = useState(false)
  const { user, hydrated, hydrate, clear } = useAuthStore()

  useEffect(() => {
    if (!hydrated) hydrate()
  }, [hydrated, hydrate])

  const onLogout = async () => {
    await handleLogout()
    clear()
    setOpen(false)
  }

  if (user) {
    const trigger = (
      <button
        type="button"
        className={
          compact
            ? 'relative inline-flex size-10 items-center justify-center text-white transition-colors hover:bg-dana-gray hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
            : 'inline-flex items-center gap-1.5 text-xs font-medium text-white transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
        }
        aria-label={`Account: ${user.email}`}
        title={user.email}
      >
        <User className={compact ? 'size-5 stroke-[1.9]' : 'size-3.5'} aria-hidden="true" />
        {compact && (
          <span
            className="absolute right-1.5 top-1.5 size-2 rounded-full bg-primary ring-2 ring-dana-dark"
            aria-hidden="true"
          />
        )}
        {!compact && <span className="max-w-[140px] truncate">Hi, {user.firstName || user.email}</span>}
      </button>
    )

    return (
      <AnimatedPopover
        trigger={trigger}
        className="w-56 border border-border p-0 shadow-popover"
        open={open}
        onOpenChange={setOpen}
      >
        <div className="space-y-3 p-4">
          <p className="truncate text-sm font-medium text-foreground">{user.email}</p>
          <button
            type="button"
            onClick={onLogout}
            className="w-full rounded-full bg-cta py-2 font-heading text-sm font-bold uppercase tracking-wide text-cta-foreground transition-colors hover:bg-cta-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Log out
          </button>
        </div>
      </AnimatedPopover>
    )
  }

  const trigger = (
    <button
      type="button"
      className={
        compact
          ? 'relative inline-flex size-10 items-center justify-center text-white transition-colors hover:bg-dana-gray hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
          : 'inline-flex items-center gap-1.5 text-xs font-medium text-white transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
      }
      aria-label="Sign in or register"
    >
      <User className={compact ? 'size-5 stroke-[1.9]' : 'size-3.5'} aria-hidden="true" />
      {!compact && <span>sign in</span>}
      {!compact && <span className="text-dana-on-dark-muted">or</span>}
      {!compact && <span>register</span>}
    </button>
  )

  const content = (
    <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'login' | 'signup')}>
      <TabsList className="grid w-full grid-cols-2 rounded-none border-b">
        <TabsTrigger
          value="login"
          className="rounded-none data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
        >
          Login
        </TabsTrigger>
        <TabsTrigger
          value="signup"
          className="rounded-none data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
        >
          Sign Up
        </TabsTrigger>
      </TabsList>

      <TabsContent value="login">
        <LoginForm
          onSuccess={(loggedInUser) => {
            useAuthStore.getState().setUser(loggedInUser)
            setOpen(false)
          }}
        />
      </TabsContent>

      <TabsContent value="signup">
        <SignupForm />
      </TabsContent>
    </Tabs>
  )

  return (
    <AnimatedPopover
      trigger={trigger}
      className="w-80 max-w-[calc(100vw-2rem)] border border-cta p-0 shadow-popover"
      open={open}
      onOpenChange={setOpen}
    >
      {content}
    </AnimatedPopover>
  )
}
