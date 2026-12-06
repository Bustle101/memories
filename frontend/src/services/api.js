// Общий HTTP-клиент для Django REST Framework
async function request(path, { method = 'GET', data, csrfToken, signal } = {}) {
  const headers = { Accept: 'application/json' }
  const isFormData = data instanceof FormData

  if (data !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json'
  }
  if (csrfToken) {
    headers['X-CSRFToken'] = csrfToken
  }

  const response = await fetch(path, {
    method,
    headers,
    credentials: 'same-origin',
    signal,
    body: data === undefined ? undefined : isFormData ? data : JSON.stringify(data)
  })

  const isJson = response.headers.get('content-type')?.includes('application/json')
  const result = response.status !== 204 && isJson ? await response.json() : null

  if (!response.ok) {
    const message = collectErrors(result).join(' ')
    const error = new Error(message || `Ошибка сервера (${response.status})`)
    error.status = response.status
    throw error
  }

  if (response.status !== 204 && !isJson) {
    throw new Error('Сервер вернул неожиданный формат ответа')
  }

  return result
}

function collectErrors(value) {
  if (typeof value === 'string') return [value]
  if (value && typeof value === 'object') {
    return Object.values(value).flatMap(collectErrors)
  }
  return []
}

// Для изменяющих запросов получаем актуальный CSRF-токен
export async function apiRequest(path, { method = 'GET', data, signal } = {}) {
  let csrfToken
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const result = await request('/api/users/csrf/', { signal })
    csrfToken = result.csrfToken
  }
  return request(path, { method, data, csrfToken, signal })
}
