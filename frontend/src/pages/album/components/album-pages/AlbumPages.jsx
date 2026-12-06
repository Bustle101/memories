import './styles/AlbumPages.css'


// Меню со страницами

function AlbumPages({ pages, activePageId, onSelectPage, onAddPage, onDeletePage, busy = false }) {
  return (
    <div className="album-pages">

      {/* Заголовок и кнопка добавления */}

      <div className="album-pages-header">

        <h2 className="album-pages-title">
          Страницы
        </h2>

        <button
          className="album-pages-add-button"
          type="button"
          disabled={busy}
          onClick={onAddPage}
          aria-label="Добавить страницу"
          title="Добавить страницу"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="M12 4V20M4 12H20" />
          </svg>
        </button>

      </div>

      {/* Список страниц */}

      <div className="album-pages-list">

        {pages.map((page) => (
          <div
            key={page.id}
            className={`album-pages-row ${
              page.id === activePageId
                ? 'album-pages-row--active'
                : ''
            }`}
          >
            
            <button
              className="album-pages-item"
              type="button"
              onClick={() => onSelectPage(page.id)}
              aria-pressed={page.id === activePageId}
            >
              {page.title}
            </button>

            {page.id !== pages[0]?.id && (
              <button
                className="album-pages-delete-button"
                type="button"
                disabled={busy}
                onClick={() => onDeletePage(page)}
                aria-label={`Удалить ${page.title}`}
                title="Удалить страницу"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M4 4L20 20" />
                  <path d="M20 4L4 20" />
                </svg>
              </button>
            )}

          </div>
        ))}

      </div>

    </div>
  )
}

export default AlbumPages