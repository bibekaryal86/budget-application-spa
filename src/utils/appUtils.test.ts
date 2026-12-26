import { describe, expect, it } from 'vitest'

import { makeCategory, makeItem, makeTransaction } from '../test/fixtures.ts'

import {
  checkNumber,
  getAmountColor,
  getBeginningOfMonth,
  getEndOfMonth,
  getFormattedCurrency,
  getFormattedDate,
  getFormattedPercent,
  getMonthBefore,
  getNumber,
  getString,
  getTxnAmountColor,
  getTxnItemAmountColor,
  isNullOrEmpty,
} from './appUtils.ts'

describe('number and string helpers', () => {
  it.each([
    [5, 5],
    ['12.5', 12.5],
    ['-3', -3],
    ['abc', 0],
    ['', 0],
    [null, 0],
    [undefined, 0],
  ])('getNumber(%j) is %d', (input, expected) => {
    expect(getNumber(input)).toBe(expected)
  })

  it.each([
    [1, true],
    ['1', true],
    [0, false],
    [-1, false],
    ['abc', false],
    [null, false],
  ])('checkNumber(%j) is %s', (input, expected) => {
    expect(checkNumber(input)).toBe(expected)
  })

  it.each([
    ['  text ', 'text'],
    [42, '42'],
    [null, ''],
    [undefined, ''],
  ])('getString(%j) is %j', (input, expected) => {
    expect(getString(input)).toBe(expected)
  })

  it.each([
    [null, true],
    [undefined, true],
    ['', true],
    ['   ', true],
    ['a', false],
  ])('isNullOrEmpty(%j) is %s', (input, expected) => {
    expect(isNullOrEmpty(input)).toBe(expected)
  })
})

describe('formatting', () => {
  it('formats currency with separators, cents and sign', () => {
    expect(getFormattedCurrency(1234.5)).toBe('$1,234.50')
    expect(getFormattedCurrency(-20)).toBe('-$20.00')
    expect(getFormattedCurrency(10, 'EUR')).toBe('€10.00')
  })

  it('shows zero as an amount but null as a dash', () => {
    expect(getFormattedCurrency(0)).toBe('$0.00')
    expect(getFormattedCurrency(null)).toBe('-')
  })

  it('formats percentages with an explicit sign', () => {
    expect(getFormattedPercent(12.34)).toBe('+12.3%')
    expect(getFormattedPercent(0)).toBe('+0.0%')
    expect(getFormattedPercent(-5)).toBe('-5.0%')
  })

  it('formats dates as yyyy-MM-dd and null as a dash', () => {
    expect(getFormattedDate(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(getFormattedDate(null)).toBe('-')
  })
})

describe('month boundaries', () => {
  it('returns the first and last day of the month', () => {
    const date = new Date(2026, 3, 17)
    expect(getBeginningOfMonth(date)).toBe('2026-04-01')
    expect(getEndOfMonth(date)).toBe('2026-04-30')
  })

  it('handles February in leap and common years', () => {
    expect(getEndOfMonth(new Date(2028, 1, 1))).toBe('2028-02-29')
    expect(getEndOfMonth(new Date(2026, 1, 1))).toBe('2026-02-28')
  })

  it('returns the start of the previous month, across years and long months', () => {
    expect(getMonthBefore(new Date(2026, 0, 15))).toBe('2025-12-01')
    expect(getMonthBefore(new Date(2026, 2, 31))).toBe('2026-02-01')
  })
})

describe('amount colors', () => {
  it('colors plain amounts by sign', () => {
    expect(getAmountColor(-1)).toBe('error.main')
    expect(getAmountColor(1)).toBe('success.main')
    expect(getAmountColor(null)).toBe('')
  })

  it.each([
    ['TRANSFER', ''],
    ['SAVINGS', 'warning.main'],
    ['INCOME', 'success.main'],
    ['FOOD', 'error.main'],
  ])('colors a %s item as %j', (typeName, expected) => {
    expect(getTxnItemAmountColor(makeItem({ category: makeCategory(typeName) }))).toBe(expected)
  })

  it('colors a transaction by its first item', () => {
    const items = [makeItem({ category: makeCategory('INCOME') }), makeItem({ category: makeCategory('FOOD') })]
    expect(getTxnAmountColor(makeTransaction({ items }))).toBe('success.main')
    expect(getTxnAmountColor(makeTransaction({ items: [] }))).toBe('')
    expect(getTxnAmountColor(null)).toBe('')
  })
})
