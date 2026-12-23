import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

import {
  BookOpen,
  CircleHelp,
  Search,
  X,
} from 'lucide-react'

import {
  HELP_ARTICLES,
  GLOSSARY,
} from './helpContent'

export function HelpCenter() {
  const location = useLocation()
  const dialogRef = useRef<HTMLDialogElement>(null)

  const [search, setSearch] = useState('')
  const [activeArticle, setActiveArticle] =
    useState<string | null>(null)

  const contextual = HELP_ARTICLES.find(
    (article) => article.route === location.pathname,
  )

  useEffect(() => {
    function openHelp() {
      setSearch('')
      setActiveArticle(contextual?.id ?? 'getting-started')

      if (!dialogRef.current?.open) {
        dialogRef.current?.showModal()
      }
    }

    window.addEventListener('chronoslab:help', openHelp)

    return () =>
      window.removeEventListener('chronoslab:help', openHelp)
  }, [contextual])

  const query = search.trim().toLowerCase()

  const articles = HELP_ARTICLES.filter((article) =>
    [
      article.title,
      article.category,
      article.description,
      ...article.steps,
    ].join(' ').toLowerCase().includes(query),
  )

  const glossary = Object.entries(GLOSSARY).filter(
    ([term, definition]) =>
      `${term} ${definition}`.toLowerCase().includes(query),
  )

  function openHelp() {
    window.dispatchEvent(new Event('chronoslab:help'))
  }

  return (
    <>
      <button
        type="button"
        className="help-launcher"
        onClick={openHelp}
        aria-label="Open Help Center"
      >
        <CircleHelp size={20} />
        Help &amp; Guide
      </button>

      <dialog
        ref={dialogRef}
        className="help-dialog"
        aria-labelledby="help-center-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            dialogRef.current?.close()
          }
        }}
      >
        <div className="help-drawer">
          <header className="help-heading">
            <BookOpen size={24} />

            <div>
              <h2 id="help-center-title">Help Center</h2>
              <p>Learn, explore and troubleshoot</p>
            </div>

            <button
              type="button"
              className="help-close"
              aria-label="Close Help Center"
              onClick={() => dialogRef.current?.close()}
            >
              <X size={21} />
            </button>
          </header>

          <label className="help-search">
            <Search size={18} />
            <input
              aria-label="Search help topics"
              placeholder="Search guides, algorithms, metrics..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </label>

          {!query && contextual && (
            <button
              type="button"
              className="help-context"
              onClick={() => setActiveArticle(contextual.id)}
            >
              <small>HELP FOR THIS WORKSPACE</small>
              <strong>{contextual.title}</strong>
            </button>
          )}

          <div className="help-scroll">
            {articles.map((article) => (
              <details
                key={article.id}
                className="help-article"
                open={query ? true : activeArticle === article.id}
                onToggle={(event) => {
                  if (!query && event.currentTarget.open) {
                    setActiveArticle(article.id)
                  }
                }}
              >
                <summary>
                  <small>{article.category}</small>
                  <strong>{article.title}</strong>
                </summary>

                <div className="help-article-content">
                  <p>{article.description}</p>

                  <ol>
                    {article.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>
              </details>
            ))}

            {glossary.length > 0 && (
              <section className="help-glossary">
                <h3>Technical glossary</h3>

                {glossary.map(([term, definition]) => (
                  <details key={term}>
                    <summary>{term}</summary>
                    <p>{definition}</p>
                  </details>
                ))}
              </section>
            )}

            {!articles.length && !glossary.length && (
              <p className="help-empty">
                No matching help topics. Try another search.
              </p>
            )}
          </div>

          <footer className="help-footer">
            ChronosLab · Local analytical workstation
          </footer>
        </div>
      </dialog>
    </>
  )
}
