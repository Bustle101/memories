import { useEffect, useState } from 'react'

import PostCard from '../post-card/PostCard'

import {
  loadPosts,
  loadPostsByAlbum,
  updatePost,
  deletePost
} from '../../../../services/postStorage'

import { matchesPost } from '../../../../services/keywordSearch'

import './styles/PostList.css'

// Отображение постов на странице

function PostList({ pageId, albumId, pages, searchQuery = '', refreshKey }) {
  const isSearching = searchQuery.trim().length > 0
  const scopeId = isSearching ? albumId : pageId
  const [posts, setPosts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)

  // Загрузка воспоминаний

  useEffect(() => {
    let cancelled = false

    async function fetchPosts() {
      setIsLoading(true)
      setError('')

      try {
        const savedPosts = isSearching
          ? await loadPostsByAlbum(scopeId)
          : await loadPosts(scopeId)

        const sortedPosts = [...savedPosts].sort(
          (firstPost, secondPost) =>
            new Date(secondPost.createdAt) -
            new Date(firstPost.createdAt)
        )

        if (!cancelled) {
          setPosts(sortedPosts)
        }
      } catch (error) {
        console.error('Ошибка загрузки постов:', error)

        if (!cancelled) {
          setError('Не удалось загрузить воспоминания')
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    fetchPosts()

    return () => {
      cancelled = true
    }
  }, [scopeId, isSearching, refreshKey, revision])

  // Редактирование воспоминания

  async function handleUpdatePost(updatedPost) {
    await updatePost(updatedPost)

    setPosts((previousPosts) =>
      previousPosts.map((post) =>
        post.id === updatedPost.id
          ? updatedPost
          : post
      )
    )

    setRevision((previous) => previous + 1)
  }

  // Удаление воспоминания

  async function handleDeletePost(postId) {
    await deletePost(postId)

    setPosts((previousPosts) =>
      previousPosts.filter(
        (post) => post.id !== postId
      )
    )

    setRevision((previous) => previous + 1)
  }

  // Воспоминания найденные в поиске
  const visiblePosts = posts.filter((post) =>
    (!isSearching || pages.some((page) => page.id === post.pageId)) &&
    matchesPost(post, searchQuery)
  )

  return (
    <div className="post-list">

      {isLoading && (
        <p className="post-list-message">
          Загрузка воспоминаний...
        </p>
      )}

      {error && (
        <p className="post-list-error" role="alert">
          {error}
        </p>
      )}

      {isSearching && !isLoading && !error && (
        <p className="post-list-message" role="status">
          {visiblePosts.length === 0
            ? 'Воспоминания не найдены'
            : `Найдено воспоминаний: ${visiblePosts.length}`}
        </p>
      )}

      {!error && visiblePosts.map((post) => (
        <div className="post-list-item" key={post.id}>
          {isSearching && (
            <p className="post-list-page">
              {pages.find((page) => page.id === post.pageId)?.title ?? 'Страница альбома'}
            </p>
          )}
          <PostCard
            post={post}
            onUpdatePost={handleUpdatePost}
            onDeletePost={handleDeletePost}
          />
        </div>
      ))}

    </div>
  )
}

export default PostList