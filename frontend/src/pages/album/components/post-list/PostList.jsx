import { useEffect, useState } from 'react'

import PostCard from '../post-card/PostCard'

import {
  getPosts,
  getPostsByAlbum,
  updatePost,
  deletePost
} from '../../../../services/postApi'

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
    const controller = new AbortController()

    async function fetchPosts() {
      setIsLoading(true)
      setError('')

      try {
        const savedPosts = isSearching
          ? await getPostsByAlbum(scopeId, { signal: controller.signal })
          : await getPosts(scopeId, { signal: controller.signal })

        const sortedPosts = [...savedPosts].sort(
          (firstPost, secondPost) =>
            new Date(secondPost.createdAt) -
            new Date(firstPost.createdAt)
        )

        if (!controller.signal.aborted) {
          setPosts(sortedPosts)
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error('Ошибка загрузки постов:', error)
          setError(error.message || 'Не удалось загрузить воспоминания')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    fetchPosts()

    return () => {
      controller.abort()
    }
  }, [scopeId, isSearching, refreshKey, revision])

  // Редактирование воспоминания

  async function handleUpdatePost(updatedPost) {
    const savedPost = await updatePost(updatedPost)

    setPosts((previousPosts) =>
      previousPosts.map((post) =>
        post.id === updatedPost.id
          ? savedPost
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