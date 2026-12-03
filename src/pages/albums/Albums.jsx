import { useMemo, useState } from 'react'

import AlbumCard from './components/album-card/AlbumCard'
import CreateAlbumModal from '../../components/create-album-modal/CreateAlbumModal'
import Search from '../../components/search/Search'
import './styles/Albums.css'

import { deletePostsByAlbum } from '../../services/postStorage'
import { matchesAlbum } from '../../services/keywordSearch'

// Страница альбомов

function Albums({ albums, setAlbums }) {
    const [searchQuery, setSearchQuery] = useState('')
    

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

    const [editingAlbum, setEditingAlbum] = useState(null)


    // открытие окна создания альбомов
    function openCreateModal() {
        setEditingAlbum(null)
        setIsCreateModalOpen(true)
    }

    // закрытие окна создания альбомов
    function closeCreateModal() {
        setIsCreateModalOpen(false)
        setEditingAlbum(null)
    }

    // сортируем альбомы по годам
    const albumsByYear = useMemo(() => {
        const groupedAlbums = {}

        albums.filter((album) => matchesAlbum(album, searchQuery)).forEach((album) => {
            if (!groupedAlbums[album.year]) {
            groupedAlbums[album.year] = []
            }

            groupedAlbums[album.year].push(album)
        })

        return Object.entries(groupedAlbums)
            .sort((firstYear, secondYear) =>
            Number(secondYear[0]) - Number(firstYear[0])
            )
        }, [albums, searchQuery])

    // создание альбома
    function handleCreateAlbum(savedAlbum) {
        setAlbums((previousAlbums) => {
            const albumExists = previousAlbums.some(
                (album) => album.id === savedAlbum.id
            )

            if (albumExists) {
                return previousAlbums.map((album) =>
                    album.id === savedAlbum.id
                    ? savedAlbum
                    : album
                )
            }

            return [...previousAlbums, savedAlbum]
        })
    }

    // редактирование альбома
    function handleEditAlbum(album) {
        setEditingAlbum(album)
        setIsCreateModalOpen(true)
    }

    // удаление альбома
    async function handleDeleteAlbum(album) {
      const confirmed = window.confirm(
        `Удалить альбом «${album.title}»?\n\n` +
        'Все страницы и воспоминания альбома будут удалены. '
      )

      if (!confirmed) {
        return
      }

      try {
        await deletePostsByAlbum(album.id)
      } catch (error) {
        console.error('Ошибка удаления постов:', error)
        window.alert('Не удалось удалить альбом')
        return
      }

      setAlbums((previousAlbums) =>
        previousAlbums.filter(
          (item) => item.id !== album.id
        )
      )
    }

  return (
    <>
      <main className="albums-page">

        <Search
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Поиск альбомов"
        />

        <div className="albums-actions">
          <button
            className="albums-create-button"
            type="button"
            onClick={openCreateModal}
          >
            Создать
          </button>
        </div>

        <section className="albums-list">
          {searchQuery.trim() && albumsByYear.length === 0 && (
            <p className="search-message" role="status">
              Альбомы не найдены
            </p>
          )}
          {albumsByYear.map(([year, albums]) => (
            <div className="albums-year-row" key={year}>
              <div className="albums-year-label">
                <span>{year}</span>
              </div>

              <div className="albums-year-container">
                <div className="albums-grid">
                  {albums.map((album) => (
                    <AlbumCard
                    key={album.id}
                    album={album}
                    onEdit={handleEditAlbum}
                    onDelete={handleDeleteAlbum}
                    />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </section>
      </main>

      {isCreateModalOpen && (
        <CreateAlbumModal
            isOpen={isCreateModalOpen}
            onClose={closeCreateModal}
            onCreate={handleCreateAlbum}
            editingAlbum={editingAlbum}
        />
      )}
    </>
  )
}

export default Albums