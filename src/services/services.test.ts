import { defaultInsightParams, defaultTransactionParams } from '@types'
import { apiHelperAuth, apiHelperCore } from '@utils'
import { describe, expect, it, vi } from 'vitest'

import { accountService, authService, budgetService, insightService, refService, txnService } from './index.ts'

const account = { name: 'A', accountType: 'CASH', bankName: 'B', status: 'ACTIVE', accountBalance: 1 }
const budget = { categoryId: 'c-1', budgetMonth: 1, budgetYear: 2026, amount: 5, notes: '' }
const txn = { txnDate: null, merchant: 'M', totalAmount: 1, items: [] }

describe('core services', () => {
  it.each([
    ['get', ['/v1/accounts'], () => accountService.readAccounts()],
    ['post', ['/v1/accounts', account], () => accountService.createAccount(account)],
    ['put', ['/v1/accounts/1', account], () => accountService.updateAccount('1', account)],
    ['delete', ['/v1/accounts/1'], () => accountService.deleteAccount('1')],
    ['get', ['/v1/budgets', { budgetMonth: 3, budgetYear: 2026 }], () => budgetService.readBudgets(3, 2026)],
    ['post', ['/v1/budgets', budget], () => budgetService.createBudget(budget)],
    ['put', ['/v1/budgets/1', budget], () => budgetService.updateBudget('1', budget)],
    ['delete', ['/v1/budgets/1'], () => budgetService.deleteBudget('1')],
    [
      'get',
      ['/v1/transactions', defaultTransactionParams],
      () => txnService.readTransactions(defaultTransactionParams),
    ],
    ['post', ['/v1/transactions', txn], () => txnService.createTransaction(txn)],
    ['put', ['/v1/transactions/1', txn], () => txnService.updateTransaction('1', txn)],
    ['delete', ['/v1/transactions/1'], () => txnService.deleteTransaction('1')],
    [
      'get',
      ['/v1/insights/cf-summaries', defaultInsightParams],
      () => insightService.readCashFlowSummaries(defaultInsightParams),
    ],
    [
      'get',
      ['/v1/insights/cat-summaries', defaultInsightParams],
      () => insightService.readCategorySummary(defaultInsightParams),
    ],
    [
      'get',
      ['/v1/insights/acc-summaries', defaultInsightParams],
      () => insightService.readAccountSummary(defaultInsightParams),
    ],
    ['get', ['/v1/category-types'], () => refService.readCategoryTypes()],
    ['get', ['/v1/categories'], () => refService.readCategories()],
    ['get', ['/v1/accounts/types'], () => refService.readAccountTypes()],
    ['get', ['/v1/accounts/statuses'], () => refService.readAccountStatuses()],
    ['get', ['/v1/accounts/banks'], () => refService.readBanks()],
    ['get', ['/v1/transactions/merchants'], () => refService.readMerchants()],
    ['get', ['/v1/transactions/tags'], () => refService.readTags()],
  ] as const)('%s %j', async (method, args, call) => {
    const spy = vi.spyOn(apiHelperCore, method).mockResolvedValue({})
    await call()
    expect(spy).toHaveBeenCalledExactlyOnceWith(...args)
  })
})

describe('authService', () => {
  it('logs in with cookies and without a stale token', async () => {
    const post = vi.spyOn(apiHelperAuth, 'post').mockResolvedValue({})
    await authService.login('me@example.com', 'pw')
    expect(post).toHaveBeenCalledWith(
      '/v1/cors/platform/{platformId}/login',
      { email: 'me@example.com', password: 'pw' },
      { withCredentials: true, noAuth: true },
    )
  })

  it('refreshes with the csrf header', async () => {
    const get = vi.spyOn(apiHelperAuth, 'get').mockResolvedValue({})
    await authService.refreshToken(7, 'csrf-1')
    expect(get).toHaveBeenCalledWith('/v1/cors/platform/{platformId}/profile/7/refresh', undefined, {
      withCredentials: true,
      noAuth: true,
      headers: { 'x-auth-csrf': 'csrf-1' },
    })
  })
})
