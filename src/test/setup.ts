import '@testing-library/jest-dom/vitest'
import { query } from '@queries'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined)
})

afterEach(() => {
  cleanup()
  query.clear()
  localStorage.clear()
  sessionStorage.clear()
  vi.useRealTimers()
})
