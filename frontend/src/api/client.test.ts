import { describe, expect, it } from 'vitest'
import { AxiosError } from 'axios'
import { getErrorMessage } from './client'

describe('API error messages', () => {
  it('explains unavailable backend connections', () => {
    const error = new AxiosError('Network Error')

    expect(getErrorMessage(error)).toMatch(
      /unable to connect/i,
    )
  })

  it('preserves ordinary error messages', () => {
    expect(
      getErrorMessage(new Error('Invalid dataset')),
    ).toBe('Invalid dataset')
  })

  it('provides a fallback for unknown errors', () => {
    expect(getErrorMessage(null)).toBe(
      'An unexpected error occurred.',
    )
  })
})
