import { ACTION_TYPE } from '@constants'
import { budgetService, refService } from '@services'
import { useAlertStore, useBudgetStore } from '@stores'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { groceries, makeBudget, metadata, restaurants } from '../../test/fixtures.ts'
import { renderWithProviders } from '../../test/renderWithProviders.tsx'

import { BudgetModal } from './BudgetModal.tsx'

const response = { data: [makeBudget()], metadata }
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))
const amount = () => screen.getByRole('spinbutton', { name: /Budget Amount/ })

beforeEach(() => {
  useBudgetStore.getState().resetBudgetState()
  useAlertStore.getState().resetAlertState()
  vi.spyOn(refService, 'readCategories').mockResolvedValue({ data: [groceries, restaurants], metadata })
})

describe('BudgetModal', () => {
  it('renders nothing while closed', () => {
    renderWithProviders(<BudgetModal />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('requires a category and an amount', async () => {
    const create = vi.spyOn(budgetService, 'createBudget').mockResolvedValue(response)
    useBudgetStore.getState().openBudgetModal(ACTION_TYPE.CREATE)
    renderWithProviders(<BudgetModal />)
    await click('Create Budget')
    expect(screen.getByText('Category is required')).toBeInTheDocument()
    expect(screen.getByText('Amount is required')).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()
  })

  it('saves an edited budget, then closes', async () => {
    const update = vi.spyOn(budgetService, 'updateBudget').mockResolvedValue(response)
    useBudgetStore.getState().openBudgetModal(ACTION_TYPE.UPDATE, makeBudget())
    renderWithProviders(<BudgetModal />)
    const notes = screen.getByRole('textbox', { name: 'Notes' })
    await userEvent.clear(notes)
    await userEvent.type(notes, 'less takeaway')
    await click('Update Budget')

    await waitFor(() => expect(useBudgetStore.getState().isBudgetModalOpen).toBe(false))
    expect(update).toHaveBeenCalledWith('b-1', {
      categoryId: 'c-1',
      budgetMonth: 3,
      budgetYear: 2026,
      amount: 400,
      notes: 'less takeaway',
    })
    expect(useAlertStore.getState().messageText).toBe('Successfully Updated Budget...')
  })

  it('stays open and alerts when saving fails', async () => {
    vi.spyOn(budgetService, 'updateBudget').mockRejectedValue(new Error('down'))
    useBudgetStore.getState().openBudgetModal(ACTION_TYPE.UPDATE, makeBudget())
    renderWithProviders(<BudgetModal />)
    await click('Update Budget')
    await waitFor(() => expect(useAlertStore.getState().messageType).toBe('error'))
    expect(useBudgetStore.getState().isBudgetModalOpen).toBe(true)
  })

  it('deletes after confirmation', async () => {
    const remove = vi.spyOn(budgetService, 'deleteBudget').mockResolvedValue(response)
    useBudgetStore.getState().openBudgetModal(ACTION_TYPE.DELETE, makeBudget())
    renderWithProviders(<BudgetModal />)
    await click('Delete Budget')
    await waitFor(() => expect(useBudgetStore.getState().isBudgetModalOpen).toBe(false))
    expect(remove).toHaveBeenCalledWith('b-1')
  })

  it('warns before discarding an edit', async () => {
    useBudgetStore.getState().openBudgetModal(ACTION_TYPE.UPDATE, makeBudget())
    renderWithProviders(<BudgetModal />)
    await userEvent.type(amount(), '5')
    await click('Cancel')
    expect(screen.getByText('Unsaved Changes')).toBeInTheDocument()
    await click('Discard Changes')
    expect(useBudgetStore.getState().isBudgetModalOpen).toBe(false)
  })

  it('closes an untouched edit without a warning', async () => {
    useBudgetStore.getState().openBudgetModal(ACTION_TYPE.UPDATE, makeBudget())
    renderWithProviders(<BudgetModal />)
    await click('Cancel')
    expect(useBudgetStore.getState().isBudgetModalOpen).toBe(false)
  })

  it('warns before discarding a new budget that was filled in', async () => {
    useBudgetStore.getState().openBudgetModal(ACTION_TYPE.CREATE)
    renderWithProviders(<BudgetModal />)
    await userEvent.type(amount(), '5')
    await click('Cancel')
    expect(screen.getByText('Unsaved Changes')).toBeInTheDocument()
  })

  it('closes an untouched new budget without a warning', async () => {
    useBudgetStore.getState().openBudgetModal(ACTION_TYPE.CREATE)
    renderWithProviders(<BudgetModal />)
    await click('Cancel')
    expect(useBudgetStore.getState().isBudgetModalOpen).toBe(false)
  })
})
