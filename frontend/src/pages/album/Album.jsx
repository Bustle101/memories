import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import Search from '../../components/search/Search'
import AlbumPages from './components/album-pages/AlbumPages'

import CreatePost from './components/create-post/CreatePost'

import PostList from './components/post-list/PostList'

import AlbumMap from './components/album-map/AlbumMap'
import { updatePageMap } from './components/album-map/mapData'

import {savePost, deletePostsByPage} from '../../services/postStorage'


import './styles/Album.css'

// Сам альбом

function Album({ albums, setAlbums }) {
  const { albumId } = useParams()

  const [activePageId, setActivePageId] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const isSearching = searchQuery.trim().length > 0
  const [postsRevision, setPostsRevision] = useState(0)

  const album = albums.find(
    (item) => item.id === albumId
  )

  if (!album) {
    return (
      <main className="album-page">
        <p>Альбом не найден</p>

        <Link to="/albums">
          Вернуться к альбомам
        </Link>
      </main>
    )
  }

  const pages = album.pages

  // Определение активной страницы

  const selectedPageId = pages.some((page) => page.id === activePageId) ? activePageId : pages[0]?.id ?? null
  
  // Получение объекта выбранной страницы
  const selectedPage = pages.find((page) => page.id === selectedPageId)

  // Изменение карты только выбранной страницы
  function handleMapChange(update) {
    setAlbums((previousAlbums) =>
      updatePageMap(
        previousAlbums,
        albumId,
        selectedPageId,
        update
      )
    )
  }
  // Выбор страницы

  function handleSelectPage(pageId) {
    setActivePageId(pageId)
  }

  // Добавление страницы

  function handleAddPage() {
    const newPageId = crypto.randomUUID()

    setAlbums((previousAlbums) =>
      previousAlbums.map((item) => {
        if (item.id !== albumId) {
          return item
        }

        const maxPageNumber = item.pages.reduce(
          (maxNumber, page) => {
            const match = page.title.match(/^Страница (\d+)$/)

            const pageNumber = match
              ? Number(match[1])
              : 0

            return Math.max(maxNumber, pageNumber)
          },
          0
        )

        const newPage = {
          id: newPageId,
          title: `Страница ${maxPageNumber + 1}`
        }

        return {
          ...item,
          pages: [...item.pages, newPage]
        }
      })
    )

    setActivePageId(newPageId)
  }

  // Удаление страницы

  async function handleDeletePage(page) {
    const confirmed = window.confirm(
      `Удалить страницу «${page.title}»?\n\n` +
      'Все воспоминания на этой странице будут удалены. ' +
      'Отменить действие будет невозможно.'
    )

    if (!confirmed) {
      return
    }

    try {
      await deletePostsByPage(page.id)

    } catch (error) {
      console.error('Ошибка удаления постов:', error)
      window.alert('Не удалось удалить страницу')
      return
    }

    setAlbums((previousAlbums) =>
      previousAlbums.map((item) => {
        if (item.id !== albumId) {
          return item
        }

        return {
          ...item,
          pages: item.pages.filter(
            (currentPage) => currentPage.id !== page.id
          )
        }
      })
    )

    setPostsRevision((previousRevision) => previousRevision + 1)

    if (selectedPageId === page.id) {
      setActivePageId(null)
    }
  }

  // Добавление воспоминания

  async function handleAddPost(post) {
    if (isSearching) {
      throw new Error(
        'Создание воспоминаний недоступно во время поиска'
      )
    }
    
    if (!selectedPageId) {
      throw new Error('Страница не выбрана')
    }

    const newPost = {
      ...post,
      albumId: albumId,
      pageId: selectedPageId,
      createdAt: new Date().toISOString()
    }

    await savePost(newPost)
    
    setPostsRevision(
      (previousRevision) => previousRevision + 1
    )

  }

  return (
    <main className="album-page">

      <Search
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Поиск воспоминаний в альбоме"
      />

      <div className="album-layout">

        {/* Левая панель со страницами */}

        <aside className="album-sidebar">

          <AlbumPages
            pages={pages}
            activePageId={selectedPageId}
            onSelectPage={handleSelectPage}
            onAddPage={handleAddPage}
            onDeletePage={handleDeletePage}
          />

        </aside>

        {/* Содержимое страницы альбома */}

        <section className="album-content">

          {selectedPageId && (
            <>
              {!isSearching && (
                <>
                  <AlbumMap
                    key={`map-${albumId}-${selectedPageId}`}
                    mapData={selectedPage?.mapData}
                    onChange={handleMapChange}
                  />

                  <CreatePost
                    key={selectedPageId}
                    onAddPost={handleAddPost}
                  />
                </>
              )}

              <PostList
                key={isSearching ? `search-${albumId}` : `posts-${selectedPageId}`}
                albumId={albumId}
                pages={pages}
                searchQuery={searchQuery}
                pageId={selectedPageId}
                refreshKey={postsRevision}
              />
            </>
          )}

        </section>

      </div>

    </main>
  )
}

export default Album