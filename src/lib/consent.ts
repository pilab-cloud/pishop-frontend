'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ConsentCategory = 'analytics' | 'marketing'
export type ConsentChoice = Record<ConsentCategory, boolean>

type ConsentState = {
  /** null until the visitor has made a choice */
  choice: ConsentChoice | null
  hydrated: boolean
  setHydrated: (hydrated: boolean) => void
  acceptAll: () => void
  rejectAll: () => void
  save: (choice: ConsentChoice) => void
  reset: () => void
}

export const useConsentStore = create<ConsentState>()(
  persist(
    (set) => ({
      choice: null,
      hydrated: false,
      setHydrated: (hydrated) => set({ hydrated }),
      acceptAll: () => set({ choice: { analytics: true, marketing: true } }),
      rejectAll: () => set({ choice: { analytics: false, marketing: false } }),
      save: (choice) => set({ choice }),
      reset: () => set({ choice: null }),
    }),
    {
      name: 'pishop-consent-v1',
      partialize: (s) => ({ choice: s.choice }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true)
      },
    },
  ),
)

/** Read outside React (e.g. in the analytics helper). */
export function hasConsent(category: ConsentCategory): boolean {
  return useConsentStore.getState().choice?.[category] === true
}
