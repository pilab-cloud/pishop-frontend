'use client'

import { useEffect, useState } from 'react'
import { FaUser } from 'react-icons/fa'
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
        className="flex items-center gap-1.5 text-white hover:text-primary transition-colors text-sm font-medium"
        aria-label={`Account: ${user.email}`}
        title={user.email}
      >
        <FaUser className="h-2.5 w-2.5" />
        {!compact && <span>Hi, {user.firstName || user.email}</span>}
      </button>
    )

    return (
      <AnimatedPopover
        trigger={trigger}
        className="w-56 p-0 border border-border shadow-popover"
        open={open}
        onOpenChange={setOpen}
      >
        <div className="p-4 space-y-3">
          <p className="text-sm text-foreground font-medium">{user.email}</p>
          <button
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
      className="flex items-center gap-1.5 text-white hover:text-primary transition-colors text-sm font-medium"
      aria-label="Sign in or register"
    >
      <FaUser className="h-2.5 w-2.5" />
      {!compact && <span>sign in</span>}
      {!compact && <span className="text-muted-foreground">or</span>}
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
      className="w-80 p-0 shadow-popover border border-black"
      open={open}
      onOpenChange={setOpen}
    >
      {content}
    </AnimatedPopover>
  )
}
