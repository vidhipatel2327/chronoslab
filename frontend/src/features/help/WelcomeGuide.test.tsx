import { describe, expect, it } from 'vitest'
import {
  render,
  screen,
  fireEvent,
} from '@testing-library/react'

import { MemoryRouter } from 'react-router-dom'
import { WelcomeGuide } from './WelcomeGuide'

function renderGuide() {
  return render(
    <MemoryRouter>
      <WelcomeGuide />
    </MemoryRouter>,
  )
}

describe('WelcomeGuide', () => {
  it('displays onboarding for new users', () => {
    renderGuide()

    expect(
      screen.getByText('Welcome to ChronosLab'),
    ).toBeInTheDocument()
  })

  it('provides a dataset upload navigation link', () => {
    renderGuide()

    expect(
      screen.getByRole('link', {
        name: /bring your own data/i,
      }),
    ).toHaveAttribute('href', '/datasets')
  })

  it('allows users to dismiss and reopen onboarding', () => {
    renderGuide()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Dismiss welcome guide',
      }),
    )

    expect(
      screen.queryByText('Welcome to ChronosLab'),
    ).not.toBeInTheDocument()

    expect(
      localStorage.getItem('chronoslab-welcome-dismissed'),
    ).toBe('true')

    fireEvent.click(
      screen.getByRole('button', {
        name: /show quick-start guide/i,
      }),
    )

    expect(
      screen.getByText('Welcome to ChronosLab'),
    ).toBeInTheDocument()
  })

  it('remembers a previously dismissed guide', () => {
    localStorage.setItem(
      'chronoslab-welcome-dismissed',
      'true',
    )

    renderGuide()

    expect(
      screen.getByRole('button', {
        name: /show quick-start guide/i,
      }),
    ).toBeInTheDocument()
  })
})
