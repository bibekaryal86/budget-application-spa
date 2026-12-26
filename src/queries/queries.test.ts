import { accountService, budgetService, txnService } from '@services'
import { waitFor } from '@testing-library/react'
import { defaultTransactionParams, type TransactionResponse } from '@types'
import { describe, expect, it, vi } from 'vitest'

import { makeAccount, makeBudget, makeTransaction, metadata } from '../test/fixtures.ts'
import { renderHookWithProviders } from '../test/renderWithProviders.tsx'

import { useCreateAccount, useDeleteAccount, useReadAccounts } from './useAccountQuery.ts'
import { useCreateBudget, useDeleteBudget, useReadBudgets, useUpdateBudget } from './useBudgetQuery.ts'
import { useDeleteTransaction, useReadTransactions } from './useTransactionQuery.ts'

const accountRequest = { name: 'A', accountType: 'CASH', bankName: 'B', status: 'ACTIVE', accountBalance: 1 }
const budgetRequest = { categoryId: 'c-1', budgetMonth: 3, budgetYear: 2026, amount: 5, notes: '' }

describe('account queries', () => {
  it('unwraps the account list', async () => {
    const accounts = [makeAccount()]
    vi.spyOn(accountService, 'readAccounts').mockResolvedValue({ data: accounts, metadata })
    const { result } = renderHookWithProviders(() => useReadAccounts())
    await waitFor(() => expect(result.current.data).toEqual({ accounts }))
  })

  it('reloads the list after creating an account', async () => {
    const read = vi.spyOn(accountService, 'readAccounts').mockResolvedValue({ data: [], metadata })
    vi.spyOn(accountService, 'createAccount').mockResolvedValue({ data: [], metadata })
    const { result } = renderHookWithProviders(() => ({ list: useReadAccounts(), create: useCreateAccount() }))
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true))
    await result.current.create.mutateAsync(accountRequest)
    await waitFor(() => expect(read).toHaveBeenCalledTimes(2))
  })

  it('does not reload the list when a delete fails', async () => {
    const read = vi.spyOn(accountService, 'readAccounts').mockResolvedValue({ data: [], metadata })
    vi.spyOn(accountService, 'deleteAccount').mockRejectedValue(new Error('no'))
    const { result } = renderHookWithProviders(() => ({ list: useReadAccounts(), remove: useDeleteAccount() }))
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true))
    await expect(result.current.remove.mutateAsync({ id: '1' })).rejects.toThrow('no')
    expect(read).toHaveBeenCalledOnce()
  })
})

describe('transaction queries', () => {
  it('unwraps transactions, totals and paging', async () => {
    const cashFlowAmounts = { incomes: 1, expenses: 2, savings: 3, balance: 4 }
    const transactions = [makeTransaction()]
    const response: TransactionResponse = {
      data: { transactions, cashFlowAmounts, categoryAmounts: [], accountAmounts: [] },
      metadata,
    }
    const read = vi.spyOn(txnService, 'readTransactions').mockResolvedValue(response)
    const { result } = renderHookWithProviders(() => useReadTransactions())
    await waitFor(() =>
      expect(result.current.data).toEqual({
        transactions,
        cashFlowAmounts,
        categoryAmounts: [],
        accountAmounts: [],
        pageInfo: metadata.responsePageInfo,
      }),
    )
    expect(read).toHaveBeenCalledWith(defaultTransactionParams)
  })

  it('marks everything derived from transactions as stale after a delete', async () => {
    vi.spyOn(txnService, 'deleteTransaction').mockResolvedValue({} as TransactionResponse)
    const { result, client } = renderHookWithProviders(() => useDeleteTransaction())
    const keys = ['transactions', 'accounts', 'merchants', 'tags', 'cfSummary', 'catSummary', 'accSummary']
    keys.forEach((key) => client.setQueryData([key], {}))
    client.setQueryData(['categories'], {})

    await result.current.mutateAsync({ id: '1' })

    keys.forEach((key) => expect(client.getQueryState([key])?.isInvalidated, key).toBe(true))
    expect(client.getQueryState(['categories'])?.isInvalidated).toBe(false)
  })
})

describe('budget queries', () => {
  const setup = async () => {
    const response = { data: [makeBudget()], metadata }
    const read = vi.spyOn(budgetService, 'readBudgets').mockResolvedValue(response)
    vi.spyOn(budgetService, 'createBudget').mockResolvedValue(response)
    vi.spyOn(budgetService, 'updateBudget').mockResolvedValue(response)
    vi.spyOn(budgetService, 'deleteBudget').mockResolvedValue(response)
    const { result } = renderHookWithProviders(() => ({
      list: useReadBudgets(3, 2026),
      create: useCreateBudget(),
      update: useUpdateBudget(),
      remove: useDeleteBudget(),
    }))
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true))
    return { read, result }
  }

  it('reads the requested month', async () => {
    const { read, result } = await setup()
    expect(read).toHaveBeenCalledWith(3, 2026)
    expect(result.current.list.data).toEqual({ budgets: [makeBudget()] })
  })

  it('reloads the month after deleting a budget', async () => {
    const { read, result } = await setup()
    await result.current.remove.mutateAsync({ id: 'b-1' })
    await waitFor(() => expect(read).toHaveBeenCalledTimes(2))
  })

  it('reloads the month after creating a budget', async () => {
    const { read, result } = await setup()
    await result.current.create.mutateAsync(budgetRequest)
    await waitFor(() => expect(read).toHaveBeenCalledTimes(2))
  })

  it('reloads the month a budget was moved out of', async () => {
    const { read, result } = await setup()
    const moved = { data: [makeBudget({ budgetMonth: 4 })], metadata }
    vi.spyOn(budgetService, 'updateBudget').mockResolvedValue(moved)
    await result.current.update.mutateAsync({ id: 'b-1', payload: { ...budgetRequest, budgetMonth: 4 } })
    await waitFor(() => expect(read).toHaveBeenCalledTimes(2))
  })

  it('reloads the month after updating a budget', async () => {
    const { read, result } = await setup()
    await result.current.update.mutateAsync({ id: 'b-1', payload: budgetRequest })
    await waitFor(() => expect(read).toHaveBeenCalledTimes(2))
  })
})
