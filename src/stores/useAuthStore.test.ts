import { query } from '@queries'
import { authService } from '@services'
import { AxiosError, type AxiosResponse } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { authToken, makeTokenResponse } from '../test/fixtures.ts'

import { useAlertStore } from './useAlertStore.ts'
import { getAccessToken, getCookie, setAccessToken, useAuthStore } from './useAuthStore.ts'

const httpError = (status: number) =>
  new AxiosError('failed', 'ERR', undefined, {}, { status, data: {} } as AxiosResponse)

const state = () => useAuthStore.getState()

beforeEach(() => {
  useAuthStore.setState(useAuthStore.getInitialState(), true)
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})

describe('getCookie', () => {
  it('finds a cookie by its exact name', () => {
    document.cookie = 'my_token=wrong'
    document.cookie = 'token=right'
    expect(getCookie('token')).toBe('right')
    expect(getCookie('missing')).toBeNull()
  })
})

describe('login', () => {
  it('stores the token and the user', () => {
    state().login(makeTokenResponse())
    expect(getAccessToken()).toBe('access-1')
    expect(state()).toMatchObject({ isAuthenticated: true, isSuperUser: true, authToken })
  })

  it('does not authenticate without an access token', () => {
    state().login(makeTokenResponse({ accessToken: null, authToken: null }))
    expect(state()).toMatchObject({ isAuthenticated: false, isSuperUser: false, authToken: null })
  })
})

describe('logout', () => {
  it('tells the server, then clears the session, cookies, cache and alerts', async () => {
    const logout = vi.spyOn(authService, 'logout').mockResolvedValue()
    document.cookie = 'csrf_token=abc; path=/'
    query.setQueryData(['accounts'], 'cached')
    useAlertStore.getState().showAlert('info', 'hello')
    state().login(makeTokenResponse())

    await state().logout()

    expect(logout).toHaveBeenCalledWith(7)
    expect(state()).toMatchObject({ isAuthenticated: false, isSuperUser: false, authToken: null })
    expect(getAccessToken()).toBe('')
    expect(getCookie('csrf_token')).toBeNull()
    expect(query.getQueryData(['accounts'])).toBeUndefined()
    expect(useAlertStore.getState().isOpen).toBe(false)
  })

  it('still clears the session when the server call fails', async () => {
    vi.spyOn(authService, 'logout').mockRejectedValue(new Error('down'))
    state().login(makeTokenResponse())
    await state().logout()
    expect(state().isAuthenticated).toBe(false)
    expect(getAccessToken()).toBe('')
  })

  it('skips the server call when nobody is logged in', async () => {
    const logout = vi.spyOn(authService, 'logout').mockResolvedValue()
    await state().logout()
    expect(logout).not.toHaveBeenCalled()
  })
})

describe('refreshTokens', () => {
  beforeEach(() => {
    vi.spyOn(authService, 'logout').mockResolvedValue()
    state().login(makeTokenResponse())
  })

  it('stores the new token, using the profile id and csrf cookie', async () => {
    document.cookie = 'csrf_token=csrf-1; path=/'
    const refresh = vi
      .spyOn(authService, 'refreshToken')
      .mockResolvedValue(makeTokenResponse({ accessToken: 'access-2' }))

    await expect(state().refreshTokens()).resolves.toBe(true)

    expect(refresh).toHaveBeenCalledWith(7, 'csrf-1')
    expect(getAccessToken()).toBe('access-2')
    expect(state().isLoading).toBe(false)
  })

  it('logs out when the server rejects the refresh token', async () => {
    vi.spyOn(authService, 'refreshToken').mockRejectedValue(httpError(401))
    await expect(state().refreshTokens()).resolves.toBe(false)
    expect(state()).toMatchObject({ isAuthenticated: false, isLoading: false })
  })

  it('keeps the session when the server is merely unavailable', async () => {
    setAccessToken('access-1')
    vi.spyOn(authService, 'refreshToken').mockRejectedValue(httpError(503))
    await expect(state().refreshTokens()).resolves.toBe(false)
    expect(state()).toMatchObject({ isAuthenticated: true, isLoading: false })
  })
})
