import { apiRequest } from './api.js'

// Преобразование данных воспоминания
function normalizePost(post) {
  const [year, month, day] = post.post_date.split('-').map(Number)

  return {
    id: post.id,
    albumId: post.album_id,
    pageId: post.page_id,
    text: post.text ?? '',
    date: { day, month, year },
    createdAt: post.created_at,
    attachments: [...post.attachments]
      .sort((a, b) => a.position - b.position)
      .map((attachment) => ({
        id: attachment.id,
        name: attachment.file_name,
        mediaType: attachment.media_type,
        url: attachment.url,
        caption: attachment.caption ?? ''
      }))
  }
}

// Текст, дата, список вложений и только новые файлы
function buildPostData(post) {
  const data = new FormData()
  const { year, month, day } = post.date
  data.append('text', post.text ?? '')
  data.append('post_date', `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`)

  const attachments = (post.attachments ?? []).map((attachment, index) => {
    const caption = attachment.caption ?? ''

    if (attachment.file instanceof File) {
      data.append(`file_${index}`, attachment.file)
      return { caption }
    }

    if (!attachment.id || !attachment.url) {
      throw new Error('Не удалось определить сохранённое вложение')
    }

    return { id: attachment.id, caption }
  })

  data.append('attachments', JSON.stringify(attachments))
  return data
}

// Воспоминания выбранной страницы
export async function getPosts(pageId, options = {}) {
  const posts = await apiRequest(`/api/pages/${pageId}/posts/`, options)
  return posts.map(normalizePost)
}

// Воспоминания всего альбома для поиска
export async function getPostsByAlbum(albumId, options = {}) {
  const posts = await apiRequest(`/api/albums/${albumId}/posts/`, options)
  return posts.map(normalizePost)
}

export async function createPost(pageId, post) {
  const savedPost = await apiRequest(`/api/pages/${pageId}/posts/`, {
    method: 'POST',
    data: buildPostData(post)
  })
  return normalizePost(savedPost)
}

export async function updatePost(post) {
  const savedPost = await apiRequest(`/api/posts/${post.id}/`, {
    method: 'PATCH',
    data: buildPostData(post)
  })
  return normalizePost(savedPost)
}

export function deletePost(postId) {
  return apiRequest(`/api/posts/${postId}/`, { method: 'DELETE' })
}
