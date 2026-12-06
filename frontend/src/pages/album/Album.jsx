import { useState, useEffect } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'

import Search from '../../components/search/Search'
import AlbumPages from './components/album-pages/AlbumPages'

import CreatePost from './components/create-post/CreatePost'

import PostList from './components/post-list/PostList'

import AlbumMap from './components/album-map/AlbumMap'

import { createPost } from '../../services/postApi'
import { createPage, deletePage } from '../../services/albumApi'


import './styles/Album.css'

// Сам альбом

function Album({ albums, setAlbums }) {
  const { albumId } = useParams()

  const [searchParams, setSearchParams] = useSearchParams()
  const activePageId = searchParams.get('page')
  const [searchQuery, setSearchQuery] = useState('')
  const isSearching = searchQuery.trim().length > 0
  const [postsRevision, setPostsRevision] = useState(0)
  const [pagesBusy, setPagesBusy] = useState(false)

  const album = albums.find(
    (item) => item.id === albumId
  )

  // Удаляем из URL идентификатор несуществующей страницы
  useEffect(() => {
    if (album && activePageId && !album.pages.some((page) => page.id === activePageId)) {
      setSearchParams((previousParams) => {
        const params = new URLSearchParams(previousParams)
        params.delete('page')
        return params
      }, { replace: true })
    }
  }, [album, activePageId, setSearchParams])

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
  
  // Выбор страницы

  function handleSelectPage(pageId) {
    setSearchParams((previousParams) => {
      const params = new URLSearchParams(previousParams)
      params.set('page', pageId)
      return params
    }, { replace: true })
  }

  // Добавление страницы

  async function handleAddPage() {
    if (pagesBusy) return
    setPagesBusy(true)
    try {
      const page = await createPage(albumId)
      setAlbums((previousAlbums) => previousAlbums.map((item) =>
        item.id === albumId
          ? { ...item, pages: [...item.pages, page] }
          : item
      ))
      handleSelectPage(page.id)
    } catch (error) {
      window.alert(error.message)
    } finally {
      setPagesBusy(false)
    }
  }

  // Удаление страницы
  async function handleDeletePage(page) {
    if (pagesBusy) return
    const confirmed = window.confirm(
      `Удалить страницу «${page.title}»?\n\n` +
      'Все воспоминания на этой странице будут удалены. ' +
      'Отменить действие будет невозможно.'
    )
    if (!confirmed) return

    setPagesBusy(true)
    try {
      await deletePage(albumId, page.id)
      setAlbums((previousAlbums) => previousAlbums.map((item) =>
        item.id === albumId
          ? { ...item, pages: item.pages.filter((current) => current.id !== page.id) }
          : item
      ))
      // Воспоминания и вложения удаляются каскадно на сервере
      setPostsRevision((value) => value + 1)
    } catch (error) {
      window.alert(error.message)
    } finally {
      setPagesBusy(false)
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

    await createPost(selectedPageId, post)
    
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
            busy={pagesBusy}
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
                    pageId={selectedPageId}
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