import { apiRequest } from './api.js'

// Незавершённые сохранения по страницам
const pendingSaves = new Map()

// Получение карты страницы
export async function getMap(pageId, options = {}) {
  const pending = pendingSaves.get(pageId)

  // При повторном открытии страницы ждём окончания записи
  if (pending) {
    await pending.catch(() => {})
  }

  options.signal?.throwIfAborted()

  return apiRequest(`/api/pages/${pageId}/map/`, options)
}

// Сохранение карты страницы
export async function saveMap(pageId, mapData) {
  if (pendingSaves.has(pageId)) {
    throw new Error('Карта уже сохраняется')
  }

  const pending = apiRequest(`/api/pages/${pageId}/map/`, {
    method: 'PUT',
    data: mapData
  })

  pendingSaves.set(pageId, pending)

  try {
    return await pending
  } finally {
    pendingSaves.delete(pageId)
  }
}
