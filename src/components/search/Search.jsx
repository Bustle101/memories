import { useState } from 'react'

import './styles/Search.css'

function Search({ placeholder = 'Поиск по ключевым словам', value = '', onChange }) {
  const [isSemantic, setIsSemantic] = useState(false)

  function toggleSearchMode() {
    setIsSemantic((previous) => !previous)
    onChange('')
  }

  return (
    <div className="search">
      <div className="search-controls">
        <div className="search-field">
          <input
            className="search-input"
            name="search"
            type="search"
            placeholder={isSemantic ? 'Семантический поиск' : placeholder}
            aria-label={isSemantic ? 'Семантический поиск' : placeholder}
            value={value}
            disabled={isSemantic}
            onChange={(event) => onChange(event.target.value)}
          />

          <svg
            className="search-icon"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="6" />
            <path d="M14.5 14.5L21 21" />
          </svg>
        </div>

        <button
          className="search-semantic-button"
          type="button"
          aria-pressed={isSemantic}
          onClick={toggleSearchMode}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3L14.5 9.5L21 12L14.5 14.5L12 21L9.5 14.5L3 12L9.5 9.5Z" />
            <path d="M19 2V8M16 5H22" />
          </svg>
          Семантический поиск
        </button>
      </div>

      {isSemantic && (
        <p className="search-message" role="status">
          Семантический поиск пока недоступен. Нажмите кнопку повторно,
          чтобы вернуться к поиску по ключевым словам.
        </p>
      )}
    </div>
  )
}

export default Search
