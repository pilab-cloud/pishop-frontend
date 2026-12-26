'use client'

import { storeConfig } from '@/config/store.config'
import { useEffect } from 'react'

/**
 * React lifecycle companion that ensures WebMCP tools are registered with clean AbortController teardown.
 */
export function WebMcpProvider({ locale }: { locale?: string }) {
  useEffect(() => {
    const toolManager = window.toolManager
    const legacyContext = document.modelContext?.registerTool
      ? document.modelContext
      : navigator.modelContext?.registerTool
        ? navigator.modelContext
        : undefined

    if (!toolManager && !legacyContext) return

    const controller = new AbortController()
    const options = { signal: controller.signal }

    const activeLocale = locale || document.documentElement.lang || storeConfig.defaultLocale
    const currency = storeConfig.defaultCurrency

    try {
      const def = {
        name: 'get_active_store_context',
        title: 'Get active store context',
        description: `Get the active locale and display currency currently selected in ${storeConfig.name}.`,
        inputSchema: { type: 'object', properties: {} },
        outputSchema: { type: 'object' },
        annotations: { readOnlyHint: true },
        execute: async () => ({
          locale: activeLocale,
          currency,
          supportedLocales: storeConfig.supportedLocales,
          supportedCurrencies: storeConfig.supportedCurrencies,
        }),
      }

      if (toolManager?.registerTool) {
        void Promise.resolve(
          toolManager.registerTool(
            {
              name: def.name,
              naturalLanguageProperties: {
                title: def.title,
                description: def.description,
                inputSchema: def.inputSchema,
                outputSchema: def.outputSchema,
                annotations: def.annotations,
              },
              execute: def.execute,
            },
            options,
          ),
        ).catch(() => {})
      } else if (legacyContext?.registerTool) {
        void Promise.resolve(legacyContext.registerTool(def, options)).catch(() => {})
      }
    } catch {
      // Ignore duplicate registrations
    }

    return () => {
      controller.abort()
    }
  }, [locale])

  return null
}
