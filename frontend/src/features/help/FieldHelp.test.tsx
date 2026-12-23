import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FieldHelp } from './FieldHelp'

describe('FieldHelp', () => {
  it('renders an accessible help explanation', () => {
    render(<FieldHelp term="Forecast horizon" />)

    expect(
      screen.getByLabelText('Help: Forecast horizon'),
    ).toBeInTheDocument()

    expect(
      screen.getByText(
        /number of future observations to predict/i,
      ),
    ).toBeInTheDocument()
  })

  it('does not display unknown glossary terms', () => {
    const { container } = render(
      <FieldHelp term="Unknown parameter" />,
    )

    expect(container).toBeEmptyDOMElement()
  })
})
