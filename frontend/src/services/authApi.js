// Выполнение HTTP-запроса
async function request( path, { method = 'GET', data, csrfToken } = {}) {
  const headers = {Accept: 'application/json'}

  const isFormData = data instanceof FormData

  if (data !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json'
  }

  if (csrfToken) {
    headers['X-CSRFToken'] = csrfToken
  }

  const response = await fetch(`/api/users/${path}/`, {
    method,
    headers,
    credentials: 'same-origin',
    body: data === undefined ? undefined: isFormData ? data: JSON.stringify(data)
  })    

  const result = response.headers
    .get('content-type')
    ?.includes('application/json')
      ? await response.json()
      : null

  if (!response.ok) {
    const message = result && typeof result === 'object'
      ? Object.values(result).flat().join(' ')
      : ''

    const error = new Error(
      message || `Ошибка сервера (${response.status})`
    )

    error.status = response.status

    throw error
  }

  return result
}

// POST-запрос с CSRF-защитой
async function post(path, data) {
  const { csrfToken } = await request('csrf')

  return request(path, {
    method: 'POST',
    data,
    csrfToken
  })
}

// Регистрация
export function registerUser(data) {
  return post('register', data)
}

// Авторизация
export function loginUser(data) {
  return post('login', data)
}

// Получение текущего пользователя
export async function getCurrentUser() {
  try {
    return await request('me')
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      return null
    }

    throw error
  }
}

// Выход из системы
export function logoutUser() {
  return post('logout')
}

// Смена пароля пользователя
export function changePassword(currentPassword, newPassword) {

  return post('change-password', {
    current_password: currentPassword,
    new_password: newPassword
  })
}


// Загрузка фотографии профиля
export function uploadAvatar(file) {

  const formData = new FormData()

  formData.append('avatar', file)

  return post('avatar', formData)
}