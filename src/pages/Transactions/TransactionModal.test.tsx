import { ACTION_TYPE } from '@constants'
import { accountService, refService, txnService } from '@services'
import { useAlertStore, useTransactionStore } from '@stores'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Transaction, TransactionResponse } from '@types'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { groceries, makeAccount, makeItem, makeTransaction, metadata } from '../../test/fixtures.ts'
import { renderWithProviders } from '../../test/renderWithProviders.tsx'

import { TransactionModal } from './TransactionModal.tsx'

const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))
const isOpen = () => useTransactionStore.getState().isTxnModalOpen

const openEdit = (txn: Transaction) => {
  useTransactionStore.getState().openTxnModal(ACTION_TYPE.UPDATE, txn)
  renderWithProviders(<TransactionModal />)
}
const openCreate = () => {
  useTransactionStore.getState().openTxnModal(ACTION_TYPE.CREATE)
  renderWithProviders(<TransactionModal />)
}

beforeEach(() => {
  useTransactionStore.getState().resetTxnState()
  useAlertStore.getState().resetAlertState()
  vi.spyOn(accountService, 'readAccounts').mockResolvedValue({ data: [makeAccount()], metadata })
  vi.spyOn(refService, 'readCategories').mockResolvedValue({ data: [groceries], metadata })
  vi.spyOn(refService, 'readMerchants').mockResolvedValue({ data: ['TRANSFER'], metadata })
  vi.spyOn(refService, 'readTags').mockResolvedValue({ data: [], metadata })
})

describe('TransactionModal validation', () => {
  it('requires the main fields', async () => {
    const create = vi.spyOn(txnService, 'createTransaction').mockResolvedValue({} as TransactionResponse)
    openCreate()
    await click('Create Transaction')
    expect(screen.getByText('Date is required')).toBeInTheDocument()
    expect(screen.getByText('Merchant is required')).toBeInTheDocument()
    expect(screen.getByText('Total Amount is required')).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()
  })

  it('requires category, account and amount on each item', async () => {
    openCreate()
    await click('Add Item')
    await click('Create Transaction')
    expect(screen.getByText('Category is required')).toBeInTheDocument()
    expect(screen.getByText('Account is required')).toBeInTheDocument()
    expect(screen.getByText('Amount is required')).toBeInTheDocument()
  })

  it.each([
    [{ txnDate: new Date(2999, 0, 1) }, 'Date cannot be in the future'],
    [{ merchant: 'x'.repeat(201) }, 'Merchant cannot exceed 200 characters'],
    [{ totalAmount: -5 }, 'Total Amount cannot be zero or negative'],
    [{ totalAmount: 25000.01 }, 'Total Amount cannot exceed $25,000'],
    [{ items: [makeItem({ amount: -1 })] }, 'Amount cannot be zero or negative'],
    [{ items: [makeItem({ amount: 10000.01 })] }, 'Amount cannot exceed $10,000'],
  ])('rejects %j', async (overrides, message) => {
    const update = vi.spyOn(txnService, 'updateTransaction').mockResolvedValue({} as TransactionResponse)
    openEdit(makeTransaction(overrides))
    await click('Update Transaction')
    expect(screen.getByText(message)).toBeInTheDocument()
    expect(update).not.toHaveBeenCalled()
  })

  it('clears the category and account errors once they are chosen', async () => {
    openCreate()
    await click('Add Item')
    await click('Create Transaction')
    await userEvent.click(screen.getByRole('combobox', { name: /Category/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'Groceries' }))
    expect(screen.queryByText('Category is required')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('combobox', { name: /Account/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'Everyday Checking' }))
    expect(screen.queryByText('Account is required')).not.toBeInTheDocument()
  })
})

describe('TransactionModal items', () => {
  it('adds two items for a new transfer, one otherwise', async () => {
    openCreate()
    await userEvent.type(screen.getByRole('textbox', { name: /Merchant/ }), 'TRANSFER')
    await click('Add Item')
    expect(screen.getByText('Items (2)')).toBeInTheDocument()
    await click('Add Item')
    expect(screen.getByText('Items (3)')).toBeInTheDocument()
  })

  it('copies category and account from the first item and sums the amounts', async () => {
    openEdit(makeTransaction({ items: [makeItem({ amount: 20.5 })] }))
    await click('Add Item')
    await waitFor(() =>
      screen.getAllByRole('combobox', { name: /Category/ }).forEach((input) => expect(input).toHaveValue('Groceries')),
    )
    screen
      .getAllByRole('combobox', { name: /Account/ })
      .forEach((input) => expect(input).toHaveValue('Everyday Checking'))
    await userEvent.type(screen.getAllByRole('spinbutton', { name: /^Amount/ })[1], '4.5')
    expect(screen.getByText('$25.00')).toBeInTheDocument()
  })
})

describe('TransactionModal saving and closing', () => {
  it('sends the edited transaction, then closes', async () => {
    const update = vi.spyOn(txnService, 'updateTransaction').mockResolvedValue({} as TransactionResponse)
    const txn = makeTransaction()
    openEdit(txn)
    const merchant = screen.getByRole('textbox', { name: /Merchant/ })
    await userEvent.clear(merchant)
    await userEvent.type(merchant, 'Market')
    await click('Update Transaction')

    await waitFor(() => expect(isOpen()).toBe(false))
    expect(update).toHaveBeenCalledWith('t-1', {
      txnDate: txn.txnDate,
      merchant: 'Market',
      totalAmount: 25,
      items: [{ id: 'i-1', transactionId: null, categoryId: 'c-1', accountId: 'a-1', amount: 25, tags: [], notes: '' }],
    })
    expect(useAlertStore.getState().messageText).toBe('Successfully Updated Transaction...')
  })

  it('deletes after confirmation', async () => {
    const remove = vi.spyOn(txnService, 'deleteTransaction').mockResolvedValue({} as TransactionResponse)
    useTransactionStore.getState().openTxnModal(ACTION_TYPE.DELETE, makeTransaction())
    renderWithProviders(<TransactionModal />)
    await click('Delete Transaction')
    await waitFor(() => expect(isOpen()).toBe(false))
    expect(remove).toHaveBeenCalledWith('t-1')
  })

  it('closes untouched forms without a warning', async () => {
    openEdit(makeTransaction())
    await click('Cancel')
    expect(isOpen()).toBe(false)
  })

  it('warns before discarding a changed item', async () => {
    openEdit(makeTransaction())
    await userEvent.type(screen.getByRole('textbox', { name: 'Notes' }), 'hi')
    await click('Cancel')
    expect(screen.getByText('Unsaved Changes')).toBeInTheDocument()
    expect(isOpen()).toBe(true)
    await click('Discard Changes')
    expect(isOpen()).toBe(false)
  })
})
