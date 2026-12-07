import './styles/AlbumCard.css'
import { Link } from 'react-router-dom'


// Постоянный пастельный цвет по идентификатору альбома
function getAlbumColor(id) {
  let hash = 0

  for (const char of String(id)) {
    hash = (Math.imul(31, hash) + char.charCodeAt(0)) >>> 0
  }

  const hue = hash % 360
  const saturation = 42 + (Math.floor(hash / 360) % 15)
  const lightness = 87 + (Math.floor(hash / 5400) % 5)

  return `hsl(${hue}, ${saturation}%, ${lightness}%)`
}

// Отображение альбома
function AlbumCard({ album, onEdit, onDelete, disabled = false }) {
  return (
    <article className="album-card">
      <div
        className="album-card-cover"
        style={{ '--album-cover-color': getAlbumColor(album.id) }}
      >

        <div className="album-card-actions">
          <button
            className="album-card-action"
            type="button"
            disabled={disabled}
            onClick={() => onEdit(album)}
            aria-label="Редактировать альбом"
            title="Редактировать"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3H3V21H21V12" />
              <path d="M16 3L21 8L10 19H5V14L16 3Z" />
            </svg>
          </button>

          <button
            className="album-card-action"
            type="button"
            disabled={disabled}
            onClick={() => onDelete(album)}
            aria-label="Удалить альбом"
            title="Удалить"
          >
            <svg
              width="20"
              height="20"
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
        </div>

        <h3 className="album-card-title">
            <Link
                className="album-card-link"
                to={`/albums/${album.id}`}
            >
                {album.title}
            </Link>
        </h3>

      </div>

      <p className="album-card-period">
        {album.period}
      </p>
    </article>
  )
}

export default AlbumCard
