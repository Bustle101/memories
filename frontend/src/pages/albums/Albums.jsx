import { useMemo, useState } from 'react'

import AlbumCard from './components/album-card/AlbumCard'
import CreateAlbumModal from '../../components/create-album-modal/CreateAlbumModal'
import Search from '../../components/search/Search'
import './styles/Albums.css'

import { createAlbum, updateAlbum, deleteAlbum } from '../../services/albumApi'
import { matchesAlbum } from '../../services/keywordSearch'

// Страница альбомов

function Albums({ albums, setAlbums }) {
    const [searchQuery, setSearchQuery] = useState('')
    

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

    const [editingAlbum, setEditingAlbum] = useState(null)
    const [deleting, setDeleting] = useState(false)


    // открытие окна создания альбомов
    function openCreateModal() {
        if (deleting) return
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
    async function handleCreateAlbum(data) {
        if (editingAlbum) {
            const savedAlbum = await updateAlbum(editingAlbum.id, data)
            setAlbums((previousAlbums) => previousAlbums.map((album) =>
                album.id === savedAlbum.id
                    ? { ...savedAlbum, pages: album.pages }
                    : album
            ))
        } else {
            const savedAlbum = await createAlbum(data)
            setAlbums((previousAlbums) => [...previousAlbums, savedAlbum])
        }
    }

    // редактирование альбома
    function handleEditAlbum(album) {
        if (deleting) return
        setEditingAlbum(album)
        setIsCreateModalOpen(true)
    }

    // удаление альбома
    async function handleDeleteAlbum(album) {
      if (deleting || isCreateModalOpen) return
      const confirmed = window.confirm(
        `Удалить альбом «${album.title}»?\n\n` +
        'Все страницы и воспоминания альбома будут удалены. '
      )

      if (!confirmed) {
        return
      }

      setDeleting(true)
      try {
        await deleteAlbum(album.id)
        setAlbums((previousAlbums) => previousAlbums.filter(
          (item) => item.id !== album.id
        ))
        // Связанные воспоминания и файлы удаляет сервер
      } catch (error) {
        window.alert(error.message)
      } finally {
        setDeleting(false)
      }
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
            disabled={deleting}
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
                    disabled={deleting}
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