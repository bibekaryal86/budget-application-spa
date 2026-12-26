import { accountService, refService } from '@services'
import { useAccountStore, useAuthStore, useMobileStore } from '@stores'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { makeAccount, metadata } from '../../test/fixtures.ts'
import { renderWithProviders } from '../../test/renderWithProviders.tsx'

import { Accounts } from './Accounts.tsx'

const checking = makeAccount({
  accountBalance: 100,
  accountBalanceHistories: [{ yearMonth: '2026-02', balance: 77 }],
})
const savings = makeAccount({ id: 'a-2', name: 'Rainy Day', accountType: 'SAVINGS', accountBalance: 250 })
const card = makeAccount({ id: 'a-3', name: 'Blue Card', accountType: 'CREDIT', bankName: 'Other Bank' })
const card2 = makeAccount({ id: 'a-4', name: 'Red Card', accountType: 'CREDIT', accountBalance: 40.5 })

const sums = () =>
  within(screen.getAllByRole('table')[0])
    .getAllByRole('cell')
    .map((c) => c.textContent)

beforeEach(() => {
  useAccountStore.getState().resetAccountState()
  useAuthStore.setState({ isSuperUser: false })
  useMobileStore.setState({ isMobile: false })
  vi.spyOn(accountService, 'readAccounts').mockResolvedValue({ data: [checking, savings, card, card2], metadata })
  for (const read of ['readAccountTypes', 'readAccountStatuses', 'readBanks'] as const) {
    vi.spyOn(refService, read).mockResolvedValue({ data: [], metadata })
  }
})

describe('Accounts page', () => {
  it('lists accounts and totals them by type', async () => {
    renderWithProviders(<Accounts />)
    expect(await screen.findByText('Rainy Day')).toBeInTheDocument()
    expect(sums()).toEqual(['$100.00', '$250.00', '$140.50'])
    expect(screen.getByText('Showing 4 accounts')).toBeInTheDocument()
  })

  it('applies all filters together, to the totals too', async () => {
    useAccountStore.setState({ filterAccountType: 'CREDIT', filterAccountBank: 'Other Bank' })
    renderWithProviders(<Accounts />)
    expect(await screen.findByText('Blue Card')).toBeInTheDocument()
    expect(screen.queryByText('Red Card')).not.toBeInTheDocument()
    expect(sums()).toEqual(['$0.00', '$0.00', '$100.00'])
    expect(screen.getByText('Filters Active')).toBeInTheDocument()
  })

  it('explains when the filters match nothing', async () => {
    useAccountStore.setState({ filterAccountStatus: 'CLOSED' })
    renderWithProviders(<Accounts />)
    expect(await screen.findByText('No accounts found')).toBeInTheDocument()
    expect(screen.getByText(/Try adjusting your filters/)).toBeInTheDocument()
  })

  it('expands balance history, for asset accounts only', async () => {
    renderWithProviders(<Accounts />)
    const expand = await screen.findAllByRole('button', { name: 'Expand balance history' })
    expect(expand).toHaveLength(2)
    await userEvent.click(expand[0])
    expect(screen.getByText('$77.00')).toBeInTheDocument()
  })

  it('offers delete to super users only', async () => {
    const { unmount } = renderWithProviders(<Accounts />)
    expect(await screen.findAllByRole('button', { name: 'Edit' })).toHaveLength(4)
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
    unmount()

    useAuthStore.setState({ isSuperUser: true })
    renderWithProviders(<Accounts />)
    await userEvent.click((await screen.findAllByRole('button', { name: 'Delete' }))[1])
    expect(useAccountStore.getState()).toMatchObject({ accountModalAction: 'DELETE', selectedAccount: savings })
  })
})
