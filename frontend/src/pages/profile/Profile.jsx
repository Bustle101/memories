import { useState, useRef } from 'react'

import { changePassword } from '../../services/authApi'

import './styles/Profile.css'


// Страница профиля

function Profile({ user, avatar, onAvatarChange, onLogout }) {

  const fileInputRef = useRef(null)

  // Состояние выхода из аккаунта

  const [logoutError, setLogoutError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  // Состояние фотографии

  const [avatarError, setAvatarError] = useState('')
  const [avatarLoading, setAvatarLoading] = useState(false)

  // Состояние формы смены пароля

  const [isChangingPassword, setIsChangingPassword] =
    useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')

  const [passwordLoading, setPasswordLoading] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordMessage, setPasswordMessage] = useState('')


  // Проверка выполнения запросов

  const isBusy =
    loggingOut ||
    avatarLoading ||
    passwordLoading


  // Проверка паролей

  const passwordsMismatch =
    repeatPassword !== '' &&
    newPassword !== repeatPassword

  const canChangePassword =
    currentPassword.length > 0 &&
    newPassword.length >= 8 &&
    newPassword === repeatPassword &&
    newPassword !== currentPassword


  // Выход из аккаунта

  async function handleLogout() {

    if (isBusy) {
      return
    }

    setLogoutError('')
    setLoggingOut(true)

    try {

      await onLogout()

    } catch (error) {

      setLogoutError(error.message)

    } finally {

      setLoggingOut(false)

    }
  }


  // Загрузка фотографии

  async function handleAvatarChange(event) {

    const file = event.target.files?.[0]

    event.target.value = ''

    if (!file || isBusy) {
      return
    }

    setAvatarError('')

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ]

    // Проверка формата фотографии

    if (!allowedTypes.includes(file.type)) {

      setAvatarError(
        'Выберите изображение JPG, PNG или WEBP'
      )

      return
    }

    // Проверка размера фотографии

    if (file.size > 2 * 1024 * 1024) {

      setAvatarError(
        'Размер фотографии не должен превышать 2 МБ'
      )

      return
    }

    setAvatarLoading(true)

    try {

      await onAvatarChange(file)

    } catch (error) {

      setAvatarError(error.message)

    } finally {

      setAvatarLoading(false)

    }
  }


  // Закрытие формы смены пароля
  function closePasswordForm() {

    setIsChangingPassword(false)

    setCurrentPassword('')
    setNewPassword('')
    setRepeatPassword('')

    setPasswordMessage('')
    setPasswordError('')
  }


  // Открытие и закрытие формы смены пароля

  function togglePasswordForm() {

    if (isBusy) {
      return
    }

    if (isChangingPassword) {

      closePasswordForm()

    } else {

      setIsChangingPassword(true)

    }
  }


  // Смена пароля

  async function handleChangePassword(event) {

    event.preventDefault()

    if (!canChangePassword || isBusy) {
      return
    }

    setPasswordError('')
    setPasswordMessage('')
    setPasswordLoading(true)

    try {

      const result = await changePassword(
        currentPassword,
        newPassword
      )

      setCurrentPassword('')
      setNewPassword('')
      setRepeatPassword('')

      setPasswordMessage(result.message)

    } catch (error) {

      setPasswordError(error.message)

    } finally {

      setPasswordLoading(false)

    }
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
              disabled={isBusy}
              hidden
            />

            <button
              className="profile-photo-button"
              type="button"
              disabled={isBusy}
              onClick={() => fileInputRef.current?.click()}
            >
              {avatarLoading
                ? 'Загрузка...'
                : 'Изменить фото'}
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
                {user.username}
              </span>

            </div>
            <div className="profile-field">
              <span className="profile-label">
                Электронная почта
              </span>

              <span className="profile-value">
                {user.email}
              </span>
            </div>


            {/* Кнопка смены пароля */}

            <button
              className="profile-button"
              type="button"
              aria-expanded={isChangingPassword}
              disabled={isBusy}
              onClick={togglePasswordForm}
            >
              {isChangingPassword
                ? 'Отменить'
                : 'Сменить пароль'}
            </button>


            {/* Кнопка выхода из аккаунта */}

            <button
              className="profile-button"
              type="button"
              disabled={isBusy}
              onClick={handleLogout}
            >
              {loggingOut
                ? 'Выход...'
                : 'Выйти'}
            </button>

            {logoutError && (
              <p className="profile-error" role="alert">
                {logoutError}
              </p>
            )}

          </div>

        </div>


        {/* Форма смены пароля */}

        {isChangingPassword && (

          <form
            className="profile-password-form"
            onSubmit={handleChangePassword}
            onChange={() => {
              setPasswordMessage('')
              setPasswordError('')
            }}
          >

            <h2 className="profile-password-title">
              Смена пароля
            </h2>


            {/* Текущий пароль */}

            <label className="profile-password-field">

              Текущий пароль

              <input
                type="password"
                name="currentPassword"
                autoComplete="current-password"
                value={currentPassword}
                disabled={isBusy}
                onChange={(event) =>
                  setCurrentPassword(event.target.value)
                }
              />

            </label>


            {/* Новый пароль */}

            <label className="profile-password-field">

              Новый пароль

              <input
                type="password"
                name="newPassword"
                autoComplete="new-password"
                value={newPassword}
                disabled={isBusy}
                onChange={(event) =>
                  setNewPassword(event.target.value)
                }
              />

            </label>

            <span className="profile-hint">
              Не менее 8 символов. Пароль должен отличаться
              от текущего.
            </span>


            {/* Повтор нового пароля */}

            <label className="profile-password-field">

              Повторите новый пароль

              <input
                type="password"
                name="repeatPassword"
                autoComplete="new-password"
                value={repeatPassword}
                aria-invalid={passwordsMismatch}
                disabled={isBusy}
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


            {/* Сохранение нового пароля */}

            <button
              className="profile-button"
              type="submit"
              disabled={!canChangePassword || isBusy}
            >
              {passwordLoading
                ? 'Сохранение...'
                : 'Сохранить пароль'}
            </button>


            {/* Сообщение об ошибке */}

            {passwordError && (
              <p className="profile-error" role="alert">
                {passwordError}
              </p>
            )}


            {/* Сообщение об успешной смене пароля */}

            {passwordMessage && (
              <p className="profile-success" role="status">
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