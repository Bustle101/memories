import { Link, useMatch } from 'react-router-dom'

import './styles/Header.css'

function Header({ albums, avatar }) {

  const albumMatch = useMatch('/albums/:albumId')

  const album = albums.find(
    (item) => item.id === albumMatch?.params.albumId
  )

  return (
    <header className="header">
      <nav className="header-container">

        <Link className="header-logo" to="/albums">
          Вспомнить
        </Link>

        {/* Путь альбома */}

        <div className="header-breadcrumbs">

          <Link className="header-navigation" to="/albums">
            Альбомы
          </Link>

          {album && (
            <>
              <span className="header-separator">/</span>

              <span className="header-album-year">
                {album.year}
              </span>

              <span className="header-separator">/</span>

              <span className="header-album-title">
                {album.title}
              </span>
            </>
          )}

        </div>

        {/* Фотография профиля */}

        <Link
          className="header-profile"
          to="/profile"
          aria-label="Профиль"
        >
          {avatar && (
            <img
              className="header-profile-image"
              src={avatar}
              alt="Фото профиля"
            />
          )}
        </Link>

      </nav>
    </header>
  )
}

export default Header