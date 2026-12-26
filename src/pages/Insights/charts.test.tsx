import type * as XCharts from '@mui/x-charts'
import type { BarChartProps } from '@mui/x-charts/BarChart'
import { insightService } from '@services'
import { useMobileStore } from '@stores'
import { render, screen, waitFor } from '@testing-library/react'
import type { AccountSummary, CategorySummary } from '@types'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { groceries, makeAccount, metadata, restaurants } from '../../test/fixtures.ts'
import { renderWithProviders } from '../../test/renderWithProviders.tsx'

import { AccountsChart } from './AccountsChart.tsx'
import { AccountsTooltip } from './AccountsTooltip.tsx'
import { CashFlowChart } from './CashFlowChart.tsx'
import { CategoriesChart } from './CategoriesChart.tsx'

// jsdom has no layout, so charts are replaced by stubs and checked by the data they receive
const { barChart, chartsContainer, axesTooltip } = vi.hoisted(() => ({
  barChart: vi.fn(),
  chartsContainer: vi.fn(),
  axesTooltip: vi.fn(),
}))
vi.mock('@mui/x-charts/BarChart', () => ({
  BarChart: (props: unknown) => {
    barChart(props)
    return null
  },
}))
vi.mock('@mui/x-charts/LineChart', () => ({ LineChart: () => null }))
vi.mock('@mui/x-charts', async (importOriginal) => ({
  ...(await importOriginal<typeof XCharts>()),
  useAxesTooltip: axesTooltip,
  ChartsContainer: (props: unknown) => {
    chartsContainer(props)
    return null
  },
}))

const period = { beginDate: '2026-03-01', endDate: '2026-03-31', selectedMonth: 3, title: 'Chart' }
const lastBarProps = () => barChart.mock.lastCall?.[0] as BarChartProps

const accountSummary = (yearMonth: string, ASSETS: number, DEBTS: number): AccountSummary => ({
  yearMonth,
  netWorth: { ASSETS, DEBTS, WORTH: ASSETS - DEBTS },
  accounts: [makeAccount({ accountBalance: ASSETS })],
})

beforeEach(() => {
  barChart.mockClear()
  chartsContainer.mockClear()
  useMobileStore.setState({ isMobile: false })
})

describe('AccountsTooltip', () => {
  const dataset = [
    { month: '2026-02', assets: 900, worths: 500 },
    { month: '2026-03', assets: 1000, worths: 750 },
  ]
  const tooltip = <AccountsTooltip dataset={dataset} assetsColor='green' worthsColor='red' />

  it('shows assets and net worth for the hovered month', () => {
    axesTooltip.mockReturnValue([{ dataIndex: 1, axisFormattedValue: '2026-03', seriesItems: [] }])
    render(tooltip)
    expect(screen.getByText('2026-03')).toBeInTheDocument()
    expect(screen.getAllByRole('row').map((row) => row.textContent)).toEqual(['Assets$1,000.00', 'Net Worth$750.00'])
  })

  it('shows nothing when no month is hovered', () => {
    axesTooltip.mockReturnValue(null)
    const { container } = render(tooltip)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('AccountsChart', () => {
  it('stacks one series per account over every month', async () => {
    const read = vi.spyOn(insightService, 'readAccountSummary').mockResolvedValue({
      data: [accountSummary('2026-02', 900, 400), accountSummary('2026-03', 1000, 250)],
      metadata,
    })
    renderWithProviders(<AccountsChart {...period} />)
    await waitFor(() => expect(barChart).toHaveBeenCalled())
    expect(lastBarProps().series).toMatchObject([{ dataKey: 'Everyday Checking', stack: 'accounts' }])
    expect(lastBarProps().dataset).toMatchObject([
      { month: '2026-02', assets: 900, debts: 400, worths: 500, 'Everyday Checking': 900 },
      { month: '2026-03', assets: 1000, debts: 250, worths: 750, 'Everyday Checking': 1000 },
    ])
    expect(read).toHaveBeenCalledWith(expect.objectContaining({ beginDate: '2026-03-01', totalMonths: 7 }))
  })

  it('says so when there is no data', async () => {
    vi.spyOn(insightService, 'readAccountSummary').mockResolvedValue({ data: [], metadata })
    renderWithProviders(<AccountsChart {...period} />)
    expect(await screen.findByText('No accounts data available')).toBeInTheDocument()
  })
})

describe('CashFlowChart', () => {
  beforeEach(() => {
    vi.spyOn(insightService, 'readCashFlowSummaries').mockResolvedValue({
      data: [{ yearMonth: '2026-03', cashFlowAmounts: { incomes: 10, expenses: 6, savings: 3, balance: 1 } }],
      metadata,
    })
  })

  it('charts each month, asking for a full year when no month is selected', async () => {
    renderWithProviders(<CashFlowChart {...period} selectedMonth={null} />)
    await waitFor(() => expect(barChart).toHaveBeenCalled())
    expect(lastBarProps().dataset).toEqual([{ month: '2026-03', incomes: 10, expenses: 6, savings: 3, balance: 1 }])
    expect(insightService.readCashFlowSummaries).toHaveBeenCalledWith(expect.objectContaining({ totalMonths: 12 }))
  })

  it('labels the amounts axis on desktop', async () => {
    renderWithProviders(<CashFlowChart {...period} />)
    await waitFor(() => expect(barChart).toHaveBeenCalled())
    expect(lastBarProps().yAxis).toMatchObject([{ label: 'Amounts ($)' }])
  })
})

describe('CategoriesChart', () => {
  it('builds a month-by-month trend, newest first', async () => {
    const data: CategorySummary[] = [
      { yearMonth: '2026-03', categoryAmounts: [{ category: groceries, amount: 50 }] },
      {
        yearMonth: '2026-02',
        categoryAmounts: [
          { category: groceries, amount: 30 },
          { category: restaurants, amount: 20 },
        ],
      },
      { yearMonth: '2026-01', categoryAmounts: [{ category: groceries, amount: 40 }] },
    ]
    vi.spyOn(insightService, 'readCategorySummary').mockResolvedValue({ data, metadata })
    renderWithProviders(<CategoriesChart {...period} />)
    await waitFor(() => expect(chartsContainer).toHaveBeenCalled())

    const { dataset } = chartsContainer.mock.lastCall?.[0] as React.ComponentProps<typeof XCharts.ChartsContainer>
    expect(dataset).toEqual([
      {
        category: 'Groceries',
        value: 50,
        trend: [
          { yearMonth: '2026-03', amount: 50, status: 'up' },
          { yearMonth: '2026-02', amount: 30, status: 'down' },
          { yearMonth: '2026-01', amount: 40, status: 'flat' },
        ],
      },
      {
        // Nothing spent in the current month, so it starts from zero
        category: 'Restaurants',
        value: 0,
        trend: [
          { yearMonth: '2026-03', amount: 0, status: 'down' },
          { yearMonth: '2026-02', amount: 20, status: 'flat' },
        ],
      },
    ])
  })
})
