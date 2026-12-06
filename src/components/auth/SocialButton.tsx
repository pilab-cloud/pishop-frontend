import React from 'react'

interface SocialButtonProps {
  icon: React.ReactNode
  label: string
  onClick: () => void
  variant?: 'login' | 'signup'
}

export const SocialButton = ({ icon, label, onClick }: SocialButtonProps) => {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="w-9 h-9 flex items-center justify-center rounded-full border border-border text-foreground transition-colors hover:bg-cta hover:text-cta-foreground hover:border-cta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {icon}
    </button>
  )
}
