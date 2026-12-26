import 'react'

export interface WebMcpToolDefinition {
  name: string
  title?: string
  description: string
  inputSchema: Record<string, unknown>
  outputSchema?: Record<string, unknown>
  annotations?: Record<string, unknown>
  execute: (args: Record<string, unknown>) => Promise<unknown>
}

export interface WebMcpSpecToolRegistration {
  name: string
  naturalLanguageProperties: {
    title?: string
    description: string
    inputSchema: Record<string, unknown>
    outputSchema?: Record<string, unknown>
    annotations?: Record<string, unknown>
  }
  execute: (args: Record<string, unknown>) => Promise<unknown>
}

export interface WebMcpToolManager {
  registerTool: (
    tool: WebMcpSpecToolRegistration,
    options?: { signal?: AbortSignal },
  ) => Promise<void> | void
}

export interface WebMcpLegacyModelContext {
  registerTool: (
    tool: WebMcpToolDefinition,
    options?: { signal?: AbortSignal },
  ) => Promise<void> | void
}

declare global {
  interface Window {
    toolManager?: WebMcpToolManager
  }
  interface Document {
    modelContext?: WebMcpLegacyModelContext
  }
  interface Navigator {
    modelContext?: WebMcpLegacyModelContext
  }
}

declare module 'react' {
  interface FormHTMLAttributes<T> {
    toolname?: string
    tooldescription?: string
  }
  interface InputHTMLAttributes<T> {
    toolparamdescription?: string
  }
  interface SelectHTMLAttributes<T> {
    toolparamdescription?: string
  }
  interface TextareaHTMLAttributes<T> {
    toolparamdescription?: string
  }
}
