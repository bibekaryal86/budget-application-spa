import { Typography } from '@mui/material'
import {
  ChartsLabelMark,
  chartsTooltipClasses,
  ChartsTooltipCell,
  ChartsTooltipPaper,
  ChartsTooltipRow,
  ChartsTooltipTable,
  useAxesTooltip,
} from '@mui/x-charts'
import { getFormattedCurrency } from '@utils'
import React from 'react'

interface AccountsTooltipProps {
  dataset: { month: string; assets: number; worths: number }[]
  assetsColor: string
  worthsColor: string
}

export const AccountsTooltip: React.FC<AccountsTooltipProps> = ({ dataset, assetsColor, worthsColor }) => {
  const tooltipData = useAxesTooltip({ directions: ['x'] })
  const axisData = tooltipData?.[0]
  const item = axisData && dataset[axisData.dataIndex]

  if (!item) return null

  const rows = [
    { label: 'Assets', value: item.assets, color: assetsColor, markType: 'square' as const },
    {
      label: 'Net Worth',
      value: item.worths,
      color: worthsColor,
      markType: axisData.seriesItems[0]?.markType ?? 'line',
    },
  ]

  return (
    <ChartsTooltipPaper className={chartsTooltipClasses.paper}>
      <ChartsTooltipTable className={chartsTooltipClasses.table}>
        <Typography component='caption'>{axisData.axisFormattedValue}</Typography>
        <tbody>
          {rows.map(({ label, value, color, markType }) => (
            <ChartsTooltipRow key={label} className={chartsTooltipClasses.row}>
              <ChartsTooltipCell
                component='th'
                className={`${chartsTooltipClasses.labelCell} ${chartsTooltipClasses.cell}`}
              >
                <div className={chartsTooltipClasses.markContainer}>
                  <ChartsLabelMark type={markType} color={color} className={chartsTooltipClasses.mark} />
                </div>
                {label}
              </ChartsTooltipCell>
              <ChartsTooltipCell
                component='td'
                className={`${chartsTooltipClasses.valueCell} ${chartsTooltipClasses.cell}`}
              >
                {getFormattedCurrency(value)}
              </ChartsTooltipCell>
            </ChartsTooltipRow>
          ))}
        </tbody>
      </ChartsTooltipTable>
    </ChartsTooltipPaper>
  )
}
