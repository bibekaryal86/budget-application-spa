import { Box, Paper, Typography, useTheme } from '@mui/material'
import CircularProgress from '@mui/material/CircularProgress'
import { BarChart } from '@mui/x-charts/BarChart'
import { useReadCashFlowSummaries } from '@queries'
import { useMobileStore } from '@stores'
import { defaultInsightParams, type InsightParams } from '@types'
import { getFormattedCurrency } from '@utils'
import React, { useMemo } from 'react'

interface CashFlowChartProps {
  beginDate: string
  endDate: string
  selectedMonth: number | null
  title?: string
  showCard?: boolean
  height?: number
}

export const CashFlowChart: React.FC<CashFlowChartProps> = ({
  beginDate,
  endDate,
  selectedMonth,
  title = 'Monthly Cash FLows',
  showCard = true,
  height = 450,
}) => {
  const theme = useTheme()
  const isMobile = useMobileStore()
  const chartSetting = {
    yAxis: isMobile
      ? [
          {
            width: 50,
          },
        ]
      : [
          {
            label: 'Amounts ($)',
            width: 75,
          },
        ],
    height: height,
  }

  const valueFormatter = (value: number | null) => getFormattedCurrency(value)

  const insightParams: InsightParams = useMemo(
    () => ({
      ...defaultInsightParams,
      beginDate,
      endDate,
      totalMonths: selectedMonth ? 7 : 12, // when month is not selected, return for a year
    }),
    [beginDate, endDate, selectedMonth],
  )
  const { data: cashFlowSummaries, isLoading } = useReadCashFlowSummaries(insightParams)

  const dataset =
    cashFlowSummaries && cashFlowSummaries.cfSummaries
      ? cashFlowSummaries.cfSummaries.data.map((item) => ({
          incomes: item.cashFlowAmounts.incomes,
          expenses: item.cashFlowAmounts.expenses,
          savings: item.cashFlowAmounts.savings,
          balance: item.cashFlowAmounts.balance,
          month: item.yearMonth,
        }))
      : []

  const series = [
    { dataKey: 'incomes', label: 'Income', valueFormatter, color: theme.palette.success.main },
    { dataKey: 'expenses', label: 'Expense', valueFormatter, color: theme.palette.error.main },
    { dataKey: 'savings', label: 'Savings', valueFormatter, color: theme.palette.warning.main },
    { dataKey: 'balance', label: 'Balance', valueFormatter, color: theme.palette.info.main },
  ]

  const chartContent = (
    <Box>
      {title && (
        <Typography variant='h6' sx={{ mb: 2, fontWeight: 'medium' }}>
          {title}
        </Typography>
      )}
      <Box sx={{ height: height, width: '100%' }}>
        {isLoading ? (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 2,
              height: '100%',
            }}
          >
            <CircularProgress size={40} />
            <Typography variant='body2' color='text.secondary'>
              Loading cash flow summaries...
            </Typography>
          </Box>
        ) : dataset.length > 0 ? (
          <BarChart
            dataset={dataset}
            xAxis={[{ dataKey: 'month' }]}
            series={series}
            {...chartSetting}
            height={height - 50}
          />
        ) : (
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              height: '100%',
            }}
          >
            <Typography variant='body2' color='text.secondary'>
              No cash flow data available
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  )

  if (showCard) {
    return (
      <Paper elevation={2} sx={{ p: 3 }}>
        {chartContent}
      </Paper>
    )
  }

  return chartContent
}
