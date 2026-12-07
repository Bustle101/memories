import './styles/Search.css'

function Search({ placeholder = 'Поиск по ключевым словам', value = '', onChange }) {
  return (
    <div className="search">
      <div className="search-controls">
        <div className="search-field">
          <input
            className="search-input"
            name="search"
            type="search"
            placeholder={placeholder}
            aria-label={placeholder}
            value={value}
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
      </div>
    </div>
  )
}

export default Search