import { CircleHelp } from 'lucide-react'
import { GLOSSARY } from './helpContent'

export function FieldHelp({
  term,
}: {
  term: string
}) {
  const definition = GLOSSARY[term]

  if (!definition) return null

  return (
    <details className="field-help">
      <summary aria-label={`Help: ${term}`}>
        <CircleHelp size={14} />
        <span>What does this mean?</span>
      </summary>

      <p>{definition}</p>
    </details>
  )
}
