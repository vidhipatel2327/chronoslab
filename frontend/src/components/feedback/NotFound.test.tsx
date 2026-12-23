import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { NotFound } from './NotFound'

describe('NotFound', () => {
  it('explains missing workspaces and offers recovery', () => {
    render(
      <MemoryRouter>
        <NotFound />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', {
        name: 'Workspace not found',
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('link', {
        name: /return to overview/i,
      }),
    ).toHaveAttribute('href', '/')
  })
})
