import { ACTION_TYPE } from '@constants'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { groceries, makeAccount, makeBudget, makeTransaction } from '../test/fixtures.ts'

import { useAccountStore } from './useAccountStore.ts'
import { useAlertStore } from './useAlertStore.ts'
import { useBudgetStore } from './useBudgetStore.ts'
import { useCategoryStore } from './useCategoryStore.ts'
import { useSpinnerStore } from './useSpinnerStore.ts'
import { useThemeStore } from './useThemeStore.ts'
import { useTransactionStore } from './useTransactionStore.ts'

beforeEach(() => {
  useAccountStore.setState(useAccountStore.getInitialState(), true)
  useBudgetStore.setState(useBudgetStore.getInitialState(), true)
  useCategoryStore.setState(useCategoryStore.getInitialState(), true)
  useTransactionStore.setState(useTransactionStore.getInitialState(), true)
  useThemeStore.setState(useThemeStore.getInitialState(), true)
})

describe('account store', () => {
  const state = () => useAccountStore.getState()
  const filters = { filterAccountType: 'CREDIT', filterAccountStatus: 'ACTIVE', filterAccountBank: 'First Bank' }

  it('opens the modal for an account and clears it on close', () => {
    const account = makeAccount()
    state().openAccountModal(ACTION_TYPE.UPDATE, account)
    expect(state()).toMatchObject({
      isAccountModalOpen: true,
      accountModalAction: 'UPDATE',
      selectedAccount: account,
    })
    state().closeAccountModal()
    expect(state()).toMatchObject({ isAccountModalOpen: false, accountModalAction: null, selectedAccount: null })
  })

  it('drops the previous selection when opened to create', () => {
    state().setSelectedAccount(makeAccount())
    state().openAccountModal(ACTION_TYPE.CREATE)
    expect(state().selectedAccount).toBeNull()
  })

  it('clears filters without touching the selection', () => {
    const account = makeAccount()
    state().setSelectedAccount(account)
    state().setAccountFilters(filters)
    expect(state()).toMatchObject(filters)
    state().clearAccountFilters()
    expect(state()).toMatchObject({
      filterAccountType: null,
      filterAccountStatus: null,
      filterAccountBank: null,
      selectedAccount: account,
    })
  })

  it('resets everything', () => {
    state().setAccountFilters(filters)
    state().openAccountModal(ACTION_TYPE.DELETE, makeAccount())
    state().resetAccountState()
    expect(state()).toEqual(useAccountStore.getInitialState())
  })
})

describe('budget store', () => {
  const state = () => useBudgetStore.getState()

  it('opens and closes the modal', () => {
    const budget = makeBudget()
    state().openBudgetModal(ACTION_TYPE.DELETE, budget)
    expect(state()).toMatchObject({ isBudgetModalOpen: true, budgetModalAction: 'DELETE', selectedBudget: budget })
    state().closeBudgetModal()
    expect(state()).toMatchObject({ isBudgetModalOpen: false, budgetModalAction: null, selectedBudget: null })
  })

  it.each(['clearBudgetFilters', 'resetBudgetState'] as const)('%s goes back to the current month', (action) => {
    vi.useFakeTimers({ now: new Date(2027, 0, 10) })
    state().setBudgetFilters({ selectedMonth: 6, selectedYear: 2020, selectedCategoryId: 'c-1' })
    state()[action]()
    expect(state()).toMatchObject({ selectedMonth: 1, selectedYear: 2027, selectedCategoryId: null })
  })
})

describe('transaction store', () => {
  const state = () => useTransactionStore.getState()

  it('opens and closes the modal', () => {
    const txn = makeTransaction()
    state().openTxnModal(ACTION_TYPE.UPDATE, txn)
    expect(state()).toMatchObject({ isTxnModalOpen: true, txnModalAction: 'UPDATE', selectedTxn: txn })
    state().closeTxnModal()
    expect(state()).toMatchObject({ isTxnModalOpen: false, txnModalAction: null, selectedTxn: null })
  })

  it('sets each filter and resets them all', () => {
    state().setTxnFilterBeginDate('2026-01-01')
    state().setTxnFilterEndDate('2026-01-31')
    state().setTxnFilterMerchant('Shop')
    state().setTxnFilterAccountId('a-1')
    state().setTxnFilterCategoryTypeId('ct-1')
    state().setTxnFilterCategoryId('c-1')
    state().setTxnFilterTags(['trip'])
    expect(state()).toMatchObject({
      txnFilterBeginDate: '2026-01-01',
      txnFilterEndDate: '2026-01-31',
      txnFilterMerchant: 'Shop',
      txnFilterAccountId: 'a-1',
      txnFilterCategoryTypeId: 'ct-1',
      txnFilterCategoryId: 'c-1',
      txnFilterTags: ['trip'],
    })
    state().resetTxnState()
    expect(state()).toEqual(useTransactionStore.getInitialState())
  })
})

describe('category store', () => {
  it('filters by type and resets', () => {
    const state = () => useCategoryStore.getState()
    state().setCategoryFilters({ selectedCategoryTypeId: 'ct-1' })
    state().setSelectedCategory(groceries)
    state().clearCategoryFilters()
    expect(state()).toMatchObject({ selectedCategoryTypeId: null, selectedCategory: groceries })
    state().resetCategoryState()
    expect(state()).toEqual(useCategoryStore.getInitialState())
  })
})

describe('alert and spinner stores', () => {
  it('keeps the alert text while hiding, until reset', () => {
    const state = () => useAlertStore.getState()
    state().showAlert('error', 'Broken')
    expect(state()).toMatchObject({ isOpen: true, messageType: 'error', messageText: 'Broken' })
    state().hideAlert()
    expect(state()).toMatchObject({ isOpen: false, messageText: 'Broken' })
    state().resetAlertState()
    expect(state().messageText).toBeNull()
  })

  it('toggles the spinner', () => {
    const state = () => useSpinnerStore.getState()
    state().showSpinner()
    expect(state().isLoading).toBe(true)
    state().hideSpinner()
    expect(state().isLoading).toBe(false)
  })
})

describe('theme store', () => {
  it('toggles the theme and saves it for the browser session', () => {
    useThemeStore.getState().toggleTheme()
    expect(useThemeStore.getState().mode).toBe('dark')
    expect(sessionStorage.getItem('theme-storage')).toContain('"mode":"dark"')
    useThemeStore.getState().toggleTheme()
    expect(useThemeStore.getState().mode).toBe('light')
  })
})
