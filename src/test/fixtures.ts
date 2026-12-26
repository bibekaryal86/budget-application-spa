import type {
  Account,
  AuthToken,
  Budget,
  Category,
  ProfilePasswordTokenResponse,
  ResponseMetadata,
  Transaction,
  TransactionItem,
} from '@types'

export const metadata: ResponseMetadata = {
  responseStatusInfo: { errMsg: null },
  responseCrudInfo: { insertedRowsCount: 0, updatedRowsCount: 0, deletedRowsCount: 0, restoredRowsCount: 0 },
  responsePageInfo: { totalItems: 0, totalPages: 0, pageNumber: 1, perPage: 100 },
}

export const groceries: Category = { id: 'c-1', name: 'Groceries', categoryType: { id: 'ct-1', name: 'FOOD' } }
export const restaurants: Category = { id: 'c-2', name: 'Restaurants', categoryType: { id: 'ct-1', name: 'FOOD' } }
export const salary: Category = { id: 'c-3', name: 'Salary', categoryType: { id: 'ct-2', name: 'INCOME' } }

export const makeCategory = (typeName: string): Category => ({
  id: `c-${typeName}`,
  name: `${typeName} category`,
  categoryType: { id: `ct-${typeName}`, name: typeName },
})

export const makeAccount = (overrides: Partial<Account> = {}): Account => ({
  id: 'a-1',
  name: 'Everyday Checking',
  accountType: 'CHECKING',
  bankName: 'First Bank',
  status: 'ACTIVE',
  accountBalance: 100,
  accountBalanceHistories: [],
  ...overrides,
})

export const makeBudget = (overrides: Partial<Budget> = {}): Budget => ({
  id: 'b-1',
  category: groceries,
  budgetMonth: 3,
  budgetYear: 2026,
  amount: 400,
  notes: 'weekly shop',
  ...overrides,
})

export const makeItem = (overrides: Partial<TransactionItem> = {}): TransactionItem => ({
  id: 'i-1',
  transaction: null,
  category: groceries,
  account: makeAccount(),
  amount: 25,
  tags: [],
  notes: '',
  ...overrides,
})

export const makeTransaction = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: 't-1',
  txnDate: new Date(2026, 2, 15),
  merchant: 'Corner Store',
  totalAmount: 25,
  items: [makeItem()],
  ...overrides,
})

export const authToken: AuthToken = {
  platform: { id: 99, platformName: 'budget' },
  profile: { id: 7, email: 'user@example.com' },
  roles: [],
  permissions: [],
  isSuperUser: true,
}

export const makeTokenResponse = (
  overrides: Partial<ProfilePasswordTokenResponse> = {},
): ProfilePasswordTokenResponse => ({
  accessToken: 'access-1',
  authToken,
  responseMetadata: metadata,
  refreshToken: null,
  csrfToken: null,
  ...overrides,
})
