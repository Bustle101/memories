import { useState, useRef } from 'react'

import './styles/Profile.css'

// Страница профиля

// Временные данные пользователя
const USER = {
  login: 'username',
  email: 'user@example.com'
}

function Profile({ avatar, onAvatarChange }) {
  const fileInputRef = useRef(null)

  const [avatarError, setAvatarError] = useState('')

  const [isChangingPassword, setIsChangingPassword] =
    useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [passwordMessage, setPasswordMessage] = useState('')

  // Проверка паролей

  const passwordsMismatch =
    repeatPassword !== '' &&
    newPassword !== repeatPassword

  const canChangePassword =
    currentPassword.length > 0 &&
    newPassword.length >= 8 &&
    newPassword === repeatPassword &&
    newPassword !== currentPassword

  // Загрузка фотографии

  function handleAvatarChange(event) {
    const file = event.target.files?.[0]

    event.target.value = ''
    setAvatarError('')

    if (!file) {
      return
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ]

    if (!allowedTypes.includes(file.type)) {
      setAvatarError('Выберите изображение JPG, PNG или WEBP')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      setAvatarError('Размер фотографии не должен превышать 2 МБ')
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
    try {
        onAvatarChange(reader.result)
    } catch {
        setAvatarError('Не удалось сохранить фотографию')
    }
    }

    reader.onerror = () => {
      setAvatarError('Не удалось загрузить фотографию')
    }

    reader.readAsDataURL(file)
  }

  // Закрытие формы смены пароля

  function closePasswordForm() {
    setIsChangingPassword(false)

    setCurrentPassword('')
    setNewPassword('')
    setRepeatPassword('')
    setPasswordMessage('')
  }

  // Смена пароля

  function handleChangePassword(event) {
    event.preventDefault()

    if (!canChangePassword) {
      return
    }

    // Здесь в дальнейшем будет запрос к серверу

    setPasswordMessage(
      'Сервер пока не подключён. Пароль не изменён.'
    )
  }

  return (
    <main className="profile-page">

      <h1 className="profile-title">
        Профиль
      </h1>

      <section className="profile-container">

        <div className="profile-main">

          {/* Фотография профиля */}

          <div className="profile-photo-section">

            <div className="profile-avatar">
              {avatar ? (
                <img
                  src={avatar}
                  alt="Фото профиля"
                />
              ) : (
                <svg
                  width="80"
                  height="80"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21V19C4 10 20 10 20 19V21" />
                </svg>
              )}
            </div>

            <input
              name="profileAvatar"
              aria-label="Фото профиля"
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarChange}
              hidden
            />

            <button
              className="profile-photo-button"
              type="button"
              onClick={() => fileInputRef.current?.click()}
            >
              Изменить фото
            </button>

            {avatarError && (
              <p className="profile-error" role="alert">
                {avatarError}
              </p>
            )}

          </div>

          {/* Информация о пользователе */}

          <div className="profile-information">

            <div className="profile-field">
              <span className="profile-label">
                Логин
              </span>

              <span className="profile-value">
                {USER.login}
              </span>
            </div>

            <div className="profile-field">
              <span className="profile-label">
                Электронная почта
              </span>

              <span className="profile-value">
                {USER.email}
              </span>
            </div>

            <button
              className="profile-button"
              type="button"
              aria-expanded={isChangingPassword}
              onClick={() => {
                if (isChangingPassword) {
                  closePasswordForm()
                } else {
                  setIsChangingPassword(true)
                }
              }}
            >
              {isChangingPassword
                ? 'Отменить'
                : 'Сменить пароль'}
            </button>

          </div>

        </div>

        {/* Форма смены пароля */}

        {isChangingPassword && (
          <form
            className="profile-password-form"
            onSubmit={handleChangePassword}
            onChange={() => setPasswordMessage('')}
          >

            <h2 className="profile-password-title">
              Смена пароля
            </h2>

            <label className="profile-password-field">
              Текущий пароль

              <input
                type="password"
                name="currentPassword"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) =>
                  setCurrentPassword(event.target.value)
                }
              />
            </label>

            <label className="profile-password-field">
              Новый пароль

              <input
                type="password"
                autoComplete="new-password"
                name="newPassword"
                value={newPassword}
                onChange={(event) =>
                  setNewPassword(event.target.value)
                }
              />
            </label>

            <span className="profile-hint">
              Не менее 8 символов. Пароль должен отличаться
              от текущего.
            </span>

            <label className="profile-password-field">
              Повторите новый пароль

              <input
                type="password"
                autoComplete="new-password"
                name="repeatPassword"
                value={repeatPassword}
                aria-invalid={passwordsMismatch}
                onChange={(event) =>
                  setRepeatPassword(event.target.value)
                }
              />
            </label>

            {passwordsMismatch && (
              <span className="profile-error" role="alert">
                Пароли не совпадают
              </span>
            )}

            <button
              className="profile-button"
              type="submit"
              disabled={!canChangePassword}
            >
              Сохранить пароль
            </button>

            {passwordMessage && (
              <p className="profile-hint" role="status">
                {passwordMessage}
              </p>
            )}

          </form>
        )}

      </section>

    </main>
  )
}

export default Profile