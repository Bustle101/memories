import { apiRequest } from './api.js'
import { MONTHS} from '../utils/dateUtils.js'

// Формат, используемый существующими компонентами
function normalizeAlbum(album) {

  const firstMonth = MONTHS[album.month_from - 1].toLowerCase()

  const period = album.month_to == null
    ? firstMonth
    : `${firstMonth} — ${MONTHS[album.month_to - 1].toLowerCase()}`

  return {
    ...album,
    period,
    pages: [...album.pages].sort((a, b) => a.position - b.position)
  }
}

export async function getAlbums(options = {}) {
  const albums = await apiRequest('/api/albums/', options)
  return albums.map(normalizeAlbum)
}

export async function createAlbum(data) {
  const album = await apiRequest('/api/albums/', { method: 'POST', data })
  return normalizeAlbum(album)
}

export async function updateAlbum(albumId, data) {
  const album = await apiRequest(`/api/albums/${albumId}/`, { method: 'PATCH', data })
  return normalizeAlbum(album)
}

export function deleteAlbum(albumId) {
  return apiRequest(`/api/albums/${albumId}/`, { method: 'DELETE' })
}

export function createPage(albumId, data = {}) {
  return apiRequest(`/api/albums/${albumId}/pages/`, { method: 'POST', data })
}

export function deletePage(albumId, pageId) {
  return apiRequest(`/api/albums/${albumId}/pages/${pageId}/`, { method: 'DELETE' })
}
