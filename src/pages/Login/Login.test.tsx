import { authService } from '@services'
import { useAlertStore, useAuthStore } from '@stores'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { makeTokenResponse, metadata } from '../../test/fixtures.ts'
import { renderWithProviders } from '../../test/renderWithProviders.tsx'

import { Login } from './Login.tsx'

const type = (label: RegExp, text: string) => userEvent.type(screen.getByLabelText(label), text)
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))

beforeEach(() => {
  useAuthStore.setState(useAuthStore.getInitialState(), true)
  useAlertStore.getState().resetAlertState()
})

describe('Login', () => {
  it('signs in with the entered credentials', async () => {
    const login = vi.spyOn(authService, 'login').mockResolvedValue(makeTokenResponse())
    renderWithProviders(<Login />)
    await type(/Username/, 'me@example.com')
    await type(/Password/, 'secret')
    await click('Sign In')
    await waitFor(() => expect(useAuthStore.getState().isAuthenticated).toBe(true))
    expect(login).toHaveBeenCalledWith('me@example.com', 'secret')
  })

  it('starts a password reset, then returns to sign in', async () => {
    const init = vi.spyOn(authService, 'resetProfileInit').mockResolvedValue({ responseMetadata: metadata })
    renderWithProviders(<Login />)
    await click('Need to reset your account?')
    await type(/Email/, 'me@example.com')
    await click('Reset Account')
    expect(await screen.findByRole('button', { name: 'Sign In' })).toBeInTheDocument()
    expect(init).toHaveBeenCalledWith('me@example.com')
  })

  it.each([
    ['longenough', 'different1', 'Passwords do not match.'],
    ['short', 'short', 'Password must be at least 8 characters long.'],
  ])('rejects new password %s / %s', async (password, confirm, message) => {
    const reset = vi.spyOn(authService, 'resetProfile').mockResolvedValue({ responseMetadata: metadata })
    renderWithProviders(<Login />, '/?is_reset=true')
    await type(/Email/, 'me@example.com')
    await type(/^New Password/, password)
    await type(/Confirm New Password/, confirm)
    await click('Reset Account')
    expect(useAlertStore.getState().messageText).toBe(message)
    expect(reset).not.toHaveBeenCalled()
  })

  it('submits a valid new password', async () => {
    const reset = vi.spyOn(authService, 'resetProfile').mockResolvedValue({ responseMetadata: metadata })
    renderWithProviders(<Login />, '/?is_reset=true')
    await type(/Email/, 'me@example.com')
    await type(/^New Password/, 'longenough')
    await type(/Confirm New Password/, 'longenough')
    await click('Reset Account')
    await waitFor(() => expect(reset).toHaveBeenCalledWith({ email: 'me@example.com', password: 'longenough' }))
  })

  it.each([
    ['/?is_validated=true', 'Profile Validated Successfully!'],
    ['/?is_validated=false', 'Profile could not be validated!'],
    ['/?is_reset=false', 'Profile could not be reset!'],
  ])('explains the result linked from an email: %s', (route, message) => {
    renderWithProviders(<Login />, route)
    expect(screen.getByText(message)).toBeInTheDocument()
  })
})
