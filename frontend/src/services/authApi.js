import { apiRequest } from './api.js'

function request(path, options) {
  return apiRequest(`/api/users/${path}/`, options)
}

function post(path, data) {
  return request(path, { method: 'POST', data })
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
    if (error.status === 401 || error.status === 403) return null
    throw error
  }
}

// Выход из системы
export function logoutUser() {
  return post('logout')
}

// Смена пароля
export function changePassword(currentPassword, newPassword) {
  return post('change-password', {
    current_password: currentPassword,
    new_password: newPassword
  })
}

// Загрузка фотографии профиля
export function uploadAvatar(file) {
  const data = new FormData()
  data.append('avatar', file)
  return post('avatar', data)
}
