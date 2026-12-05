import { useEffect, useState } from 'react'

import './styles/PostCard.css'

import CreatePost from '../create-post/CreatePost'

// Отображение поста

// Форматирование даты
function formatDate(date) {
  const day = String(date.day).padStart(2, '0')
  const month = String(date.month).padStart(2, '0')

  return `${day}.${month}.${date.year}`
}

// Отображение фотографии или видео
function PostMedia({ attachment }) {
  const file = attachment.file ?? attachment
  const caption = attachment.caption ?? ''

  const [mediaUrl, setMediaUrl] = useState('')

  const isImage = file.type.startsWith('image/')
  const isVideo = file.type.startsWith('video/')

  useEffect(() => {
    const url = URL.createObjectURL(file)

    setMediaUrl(url)

    return () => {
      URL.revokeObjectURL(url)
    }
  }, [file])

  return (
    <div className="post-media">

      <div className="post-media-container">

        {mediaUrl && isImage && (
          <img
            className="post-media-content"
            src={mediaUrl}
            alt={caption || file.name}
            loading="lazy"
          />
        )}

        {mediaUrl && isVideo && (
          <video
            className="post-media-content"
            src={mediaUrl}
            controls
            preload="metadata"
          />
        )}

      </div>

      {caption && (
        <p className="post-media-caption">
          {caption}
        </p>
      )}

    </div>
  )
}


function PostCard({
  post,
  onUpdatePost,
  onDeletePost
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const attachments = post.attachments ?? []

  // Сохранение изменений

  async function handleSaveEdit(updatedPost) {
    await onUpdatePost(updatedPost)

    setIsEditing(false)
  }

  // Удаление воспоминания

  async function handleDeletePost() {
    if (isDeleting) {
      return
    }

    const confirmed = window.confirm(
      'Удалить это воспоминание?\n\n' +
      'Текст, фотографии и видео будут удалены. ' +
      'Отменить действие будет невозможно.'
    )

    if (!confirmed) {
      return
    }

    setIsDeleting(true)

    try {
      await onDeletePost(post.id)
    } catch (error) {
      console.error('Ошибка удаления поста:', error)

      window.alert(
        'Не удалось удалить воспоминание'
      )
    } finally {
      setIsDeleting(false)
    }
  }

  // Режим редактирования

  if (isEditing) {
    return (
      <CreatePost
        editingPost={post}
        onAddPost={handleSaveEdit}
        onCancel={() => setIsEditing(false)}
      />
    )
  }


  return (
    <article className="post-card">

      {/* Кнопки редактирования и удаления */}

      <div className="post-card-actions">

        <button
          className="post-card-action"
          type="button"
          disabled={isDeleting}
          onClick={() => setIsEditing(true)}
          aria-label="Редактировать воспоминание"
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
          className="post-card-action"
          type="button"
          disabled={isDeleting}
          onClick={handleDeletePost}
          aria-label="Удалить воспоминание"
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

      {/* Текст воспоминания */}

      {post.text && (
        <div className="post-card-text">
          {post.text}
        </div>
      )}

      {/* Фотографии и видео */}

      {attachments.length > 0 && (
        <div
          className={`post-card-media ${
            attachments.length === 1
              ? 'post-card-media--single'
              : ''
          }`}
        >
          {attachments.map((attachment, index) => (
            <PostMedia
              key={attachment.id ?? index}
              attachment={attachment}
            />
          ))}
        </div>
      )}

      {/* Дата воспоминания */}

      <div className="post-card-footer">
        <time
          className="post-card-date"
          dateTime={
            `${post.date.year}-` +
            `${String(post.date.month).padStart(2, '0')}-` +
            String(post.date.day).padStart(2, '0')
          }
        >
          {formatDate(post.date)}
        </time>
      </div>

    </article>
  )
}

export default PostCard