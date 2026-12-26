import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { InsightsSelectorModal } from './InsightsSelectorModal.tsx'

const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))

const setup = (initialYear: number, initialMonth: number | null) => {
  const onSelect = vi.fn()
  const onClose = vi.fn()
  render(<InsightsSelectorModal open {...{ onSelect, onClose, initialYear, initialMonth }} />)
  return { onSelect, onClose }
}

describe('InsightsSelectorModal', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 2, 15), toFake: ['Date'] })
  })

  it('offers the last five years, and no future months', async () => {
    setup(2026, 3)
    expect(screen.getByRole('button', { name: '2022' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '2021' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'April' })).not.toBeInTheDocument()
    await click('2025')
    expect(screen.getByRole('button', { name: 'December' })).toBeInTheDocument()
  })

  it('applies the chosen year and month, then closes', async () => {
    const { onSelect, onClose } = setup(2026, 3)
    await click('2024')
    await click('July')
    await click('Apply Selection')
    expect(onSelect).toHaveBeenCalledWith(2024, 7)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('moves to the latest month when the chosen one has not happened yet', async () => {
    const { onSelect } = setup(2025, 11)
    await click('2026')
    await click('Apply Selection')
    expect(onSelect).toHaveBeenCalledWith(2026, 3)
  })

  it('can select a whole year', async () => {
    const { onSelect } = setup(2025, 11)
    await userEvent.click(screen.getByRole('checkbox', { name: 'View by Year Only' }))
    expect(screen.queryByRole('button', { name: 'November' })).not.toBeInTheDocument()
    await click('Apply Selection')
    expect(onSelect).toHaveBeenCalledWith(2025, null)
  })

  it('resets to the current month', async () => {
    const { onSelect } = setup(2024, null)
    await click('Reset')
    await click('Apply Selection')
    expect(onSelect).toHaveBeenCalledWith(2026, 3)
  })
})
