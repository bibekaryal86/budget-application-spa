import { useAlertStore, useAuthStore } from '@stores'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React, { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { groceries, restaurants, salary } from '../test/fixtures.ts'
import { renderWithProviders } from '../test/renderWithProviders.tsx'

import { Alert, AutoComplete, CategoryAndTypesList, Routes } from './index.ts'

vi.mock('@routes', () => ({
  routes: [
    { path: '/', component: () => <p>login page</p> },
    { path: '/home', component: () => <p>home page</p>, isProtected: true },
    { path: '/accounts', component: () => <p>accounts page</p>, isProtected: true },
    { path: '*', component: () => <p>not found page</p> },
  ],
}))

describe('Alert', () => {
  beforeEach(() => useAlertStore.getState().resetAlertState())

  it('shows nothing until there is a message, and can be dismissed', async () => {
    render(<Alert />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    React.act(() => useAlertStore.getState().showAlert('error', 'It broke'))
    expect(screen.getByRole('alert')).toHaveTextContent('It broke')

    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await waitFor(() => expect(useAlertStore.getState().messageText).toBeNull())
  })
})

describe('Routes', () => {
  it.each([
    [false, '/', 'login page'],
    [false, '/accounts', 'login page'],
    [true, '/', 'home page'],
    [true, '/accounts', 'accounts page'],
    [true, '/nope', 'not found page'],
  ])('authenticated=%s at %s shows the %s', (isAuthenticated, path, expected) => {
    useAuthStore.setState({ isAuthenticated })
    renderWithProviders(<Routes />, path)
    expect(screen.getByText(expected)).toBeInTheDocument()
  })
})

describe('AutoComplete', () => {
  const Harness = () => {
    const [value, setValue] = useState('')
    return (
      <AutoComplete label='Merchant' value={value} onChange={setValue} dataList={['Corner Store', 'Cafe', 'Bank']} />
    )
  }

  it('suggests matches ignoring case, and fills in the chosen one', async () => {
    render(<Harness />)
    await userEvent.type(screen.getByLabelText('Merchant'), 'cA')
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Cafe'])

    await userEvent.click(screen.getByRole('menuitem', { name: 'Cafe' }))
    expect(screen.getByLabelText('Merchant')).toHaveValue('Cafe')
    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument()
  })

  it('accepts a value that is not in the list', async () => {
    render(<Harness />)
    await userEvent.type(screen.getByLabelText('Merchant'), 'New Shop')
    expect(screen.getByLabelText('Merchant')).toHaveValue('New Shop')
    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument()
  })
})

describe('CategoryAndTypesList', () => {
  const Harness = ({ typeId = '', categoryId = '' }: { typeId?: string; categoryId?: string }) => {
    const [selectedType, setSelectedType] = useState(typeId)
    const [selectedCategory, setSelectedCategory] = useState(categoryId)
    return (
      <CategoryAndTypesList
        selectedCategoryTypeId={selectedType}
        selectedCategoryId={selectedCategory}
        setSelectedCategoryTypeId={setSelectedType}
        setSelectedCategoryId={setSelectedCategory}
        categoryTypesList={[groceries.categoryType, salary.categoryType]}
        categoriesList={[groceries, restaurants, salary]}
      />
    )
  }
  const type = () => screen.getByRole('combobox', { name: 'Category Type' })
  const category = () => screen.getByRole('combobox', { name: 'Category' })
  const choose = async (input: HTMLElement, option: string) => {
    await userEvent.click(input)
    await userEvent.click(screen.getByRole('option', { name: option }))
  }

  it('offers only categories of the selected type', async () => {
    render(<Harness typeId='ct-1' />)
    await userEvent.click(category())
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Groceries', 'Restaurants'])
  })

  it('fills in the type when a category is chosen first', async () => {
    render(<Harness />)
    await choose(category(), 'Salary')
    expect(type()).toHaveValue('INCOME')
  })

  it('clears a category that does not belong to a newly chosen type', async () => {
    render(<Harness typeId='ct-1' categoryId='c-1' />)
    expect(category()).toHaveValue('Groceries')
    await choose(type(), 'INCOME')
    expect(category()).toHaveValue('')
  })
})
