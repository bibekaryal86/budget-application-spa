import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, renderHook } from '@testing-library/react'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'

const createWrapper = (route: string) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
    </QueryClientProvider>
  )
  return { client, wrapper }
}

export const renderWithProviders = (ui: React.ReactElement, route = '/') => {
  const { client, wrapper } = createWrapper(route)
  return { client, ...render(ui, { wrapper }) }
}

export const renderHookWithProviders = <T,>(hook: () => T) => {
  const { client, wrapper } = createWrapper('/')
  return { client, ...renderHook(hook, { wrapper }) }
}
