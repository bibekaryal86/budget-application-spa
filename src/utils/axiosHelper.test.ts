import { setAccessToken, useAlertStore, useAuthStore, useSpinnerStore } from '@stores'
import { AxiosError, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { apiHelperAuth, apiHelperCore, extractAxiosErrorMessage } from './axiosHelper.ts'

const respond = (config: InternalAxiosRequestConfig, status: number, data: unknown = {}): AxiosResponse => ({
  status,
  data,
  statusText: '',
  headers: {},
  config,
})

const httpError = (config: InternalAxiosRequestConfig, status: number, data: unknown = {}) =>
  new AxiosError('failed', 'ERR', config, {}, respond(config, status, data))

const config = { headers: {} } as InternalAxiosRequestConfig

describe('extractAxiosErrorMessage', () => {
  it('prefers the message sent by the server', () => {
    const data = { responseMetadata: { responseStatusInfo: { errMsg: 'Name already used' } } }
    expect(extractAxiosErrorMessage(httpError(config, 400, data))).toBe('Name already used')
  })

  it.each([
    [401, 'Unauthorized - Please login again'],
    [403, 'Forbidden - You do not have permission'],
    [404, 'Resource not found'],
    [500, 'Server error - Please try again later'],
    [502, 'Bad gateway - Service temporarily unavailable'],
    [503, 'Service unavailable - Please try again later'],
    [504, 'Gateway timeout - Service took too long to respond'],
    [422, 'Client error - Please check your request'],
    [599, 'Server error - Please try again later'],
  ])('describes status %d', (status, expected) => {
    expect(extractAxiosErrorMessage(httpError(config, status))).toBe(expected)
  })

  it('describes a request that got no response', () => {
    const error = new AxiosError('Network Error', 'ERR_NETWORK', config, {})
    expect(extractAxiosErrorMessage(error)).toBe('Network error - Please check your connection')
  })

  it('falls back for anything else', () => {
    expect(extractAxiosErrorMessage(new Error('boom'))).toBe('An unexpected error occurred')
    expect(extractAxiosErrorMessage(null)).toBe('An unexpected error occurred')
  })
})

describe('api helpers', () => {
  const ok = () => vi.fn<AxiosAdapter>((c) => Promise.resolve(respond(c, 200, { ok: true })))

  beforeEach(() => {
    useAlertStore.getState().resetAlertState()
    useSpinnerStore.getState().resetSpinnerState()
  })

  it('returns the response body and sends the method, params and base url', async () => {
    const adapter = ok()
    await expect(apiHelperCore.get('/v1/things', { page: 2 }, { adapter })).resolves.toEqual({ ok: true })
    expect(adapter.mock.calls[0][0]).toMatchObject({
      method: 'get',
      baseURL: '/api',
      url: '/v1/things',
      params: { page: 2 },
    })
  })

  it.each(['post', 'put', 'patch'] as const)('sends the body with %s', async (method) => {
    const adapter = ok()
    await apiHelperCore[method]('/v1/things', { name: 'x' }, { adapter })
    expect(adapter.mock.calls[0][0]).toMatchObject({ method, data: JSON.stringify({ name: 'x' }) })
  })

  it('fills in the platform id', async () => {
    const adapter = ok()
    await apiHelperAuth.delete('/platform/{platformId}/x', { adapter })
    expect(adapter.mock.calls[0][0]).toMatchObject({
      method: 'delete',
      baseURL: '/api/auth',
      url: '/platform/99/x',
    })
  })

  it('sends the access token unless noAuth is set', async () => {
    setAccessToken('token-1')
    const adapter = ok()
    await apiHelperCore.get('/a', undefined, { adapter })
    await apiHelperCore.get('/b', undefined, { adapter, noAuth: true })
    expect(adapter.mock.calls[0][0].headers.Authorization).toBe('Bearer token-1')
    expect(adapter.mock.calls[1][0].headers.Authorization).toBeUndefined()
  })

  it('shows the spinner only while the request is running', async () => {
    let during = false
    const adapter: AxiosAdapter = (c) => {
      during = useSpinnerStore.getState().isLoading
      return Promise.resolve(respond(c, 200))
    }
    await apiHelperCore.get('/a', undefined, { adapter })
    expect(during).toBe(true)
    expect(useSpinnerStore.getState().isLoading).toBe(false)
  })

  it('shows an alert, hides the spinner and rethrows on failure', async () => {
    const adapter: AxiosAdapter = (c) => Promise.reject(httpError(c, 404))
    await expect(apiHelperCore.get('/a', undefined, { adapter })).rejects.toBeInstanceOf(AxiosError)
    expect(useAlertStore.getState()).toMatchObject({ messageType: 'error', messageText: 'Resource not found' })
    expect(useSpinnerStore.getState().isLoading).toBe(false)
  })

  it('stays quiet on failure when showError is false', async () => {
    const adapter: AxiosAdapter = (c) => Promise.reject(httpError(c, 404))
    await expect(apiHelperCore.get('/a', undefined, { adapter, showError: false })).rejects.toThrow()
    expect(useAlertStore.getState().isOpen).toBe(false)
  })

  describe('on a 401', () => {
    const mockRefresh = (success: boolean) => {
      const refreshTokens = vi.fn(async () => {
        await Promise.resolve()
        if (success) setAccessToken('fresh')
        return success
      })
      vi.spyOn(useAuthStore, 'getState').mockReturnValue({ ...useAuthStore.getInitialState(), refreshTokens })
      return refreshTokens
    }

    // Accepts only the refreshed token
    const guarded = () =>
      vi.fn<AxiosAdapter>((c) =>
        c.headers.Authorization === 'Bearer fresh'
          ? Promise.resolve(respond(c, 200, 'secret'))
          : Promise.reject(httpError(c, 401)),
      )

    beforeEach(() => setAccessToken('stale'))

    it('refreshes the token and retries', async () => {
      const refresh = mockRefresh(true)
      const adapter = guarded()
      await expect(apiHelperCore.get('/a', undefined, { adapter })).resolves.toBe('secret')
      expect(refresh).toHaveBeenCalledOnce()
      expect(adapter).toHaveBeenCalledTimes(2)
    })

    it('shares one refresh between simultaneous requests', async () => {
      const refresh = mockRefresh(true)
      const adapter = guarded()
      const get = (url: string) => apiHelperCore.get(url, undefined, { adapter })
      await expect(Promise.all([get('/a'), get('/b')])).resolves.toEqual(['secret', 'secret'])
      expect(refresh).toHaveBeenCalledOnce()
    })

    it('gives up when the refresh fails', async () => {
      mockRefresh(false)
      const adapter = guarded()
      await expect(apiHelperCore.get('/a', undefined, { adapter })).rejects.toThrow()
      expect(adapter).toHaveBeenCalledOnce()
    })

    it('stops after two retries if the server keeps refusing', async () => {
      mockRefresh(true)
      const adapter = vi.fn<AxiosAdapter>((c) => Promise.reject(httpError(c, 401)))
      await expect(apiHelperCore.get('/a', undefined, { adapter })).rejects.toThrow()
      expect(adapter).toHaveBeenCalledTimes(3)
    })

    it.each(['/x/refresh', '/x/logout'])('never tries to refresh for %s', async (url) => {
      const refresh = mockRefresh(true)
      const adapter = guarded()
      await expect(apiHelperAuth.get(url, undefined, { adapter })).rejects.toThrow()
      expect(refresh).not.toHaveBeenCalled()
    })
  })
})
