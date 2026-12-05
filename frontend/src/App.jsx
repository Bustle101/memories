import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import MainLayout from './components/layout/MainLayout'
import SignIn from './pages/sign-in/SignIn'
import SignUp from './pages/sign-up/SignUp'
import Albums from './pages/albums/Albums'
import Album from './pages/album/Album'
import Profile from './pages/profile/Profile'

import { loadAlbums, saveAlbums } from './services/albumStorage'
import { getCurrentUser, logoutUser, uploadAvatar} from './services/authApi'


// Компонент для авторизованного пользователя

function AuthenticatedApp({ user, onLogout, onUserChange }) {

  // Состояние альбомов пользователя

  const [albums, setAlbums] = useState(
    () => loadAlbums(user.id)
  )

  const avatar = user.avatar || ''

  // Сохранение альбомов при изменении

  useEffect(() => {
    saveAlbums(albums, user.id)
  }, [albums, user.id])


  // Изменение фотографии профиля
  async function handleAvatarChange(file) {

    const updatedUser = await uploadAvatar(file)

    onUserChange(updatedUser)
  }

  return (
    <Routes>

      <Route
        element={
          <MainLayout
            albums={albums}
            avatar={avatar}
          />
        }
      >

        <Route
          path="/albums"
          element={
            <Albums
              albums={albums}
              setAlbums={setAlbums}
            />
          }
        />

        <Route
          path="/albums/:albumId"
          element={
            <Album
              albums={albums}
              setAlbums={setAlbums}
            />
          }
        />

        <Route
          path="/profile"
          element={
            <Profile
              user={user}
              avatar={avatar}
              onAvatarChange={handleAvatarChange}
              onLogout={onLogout}
            />
          }
        />

      </Route>

      <Route
        path="*"
        element={<Navigate to="/albums" replace />}
      />

    </Routes>
  )
}


// Основной компонент приложения

function App() {

  // Данные текущего пользователя

  const [user, setUser] = useState(null)

  // Состояние загрузки и ошибки

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Проверка сессии при открытии приложения

  useEffect(() => {
    let active = true

    getCurrentUser()
      .then((currentUser) => {
        if (active) {
          setUser(currentUser)
        }
      })
      .catch(() => {
        if (active) {
          setError('Не удалось подключиться к серверу')
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [])

  // Выход из аккаунта

  async function handleLogout() {
    await logoutUser()
    setUser(null)
  }

  // Ожидание ответа сервера

  if (loading) {
    return <p role="status">Загрузка...</p>
  }

  // Ошибка подключения к серверу

  if (error) {
    return (
      <main>
        <p role="alert">{error}</p>

        <button onClick={() => window.location.reload()}>
          Повторить
        </button>
      </main>
    )
  }

  return (
    <BrowserRouter>

      {user ? (

        <AuthenticatedApp
          key={user.id}
          user={user}
          onLogout={handleLogout}
          onUserChange={(updatedUser) => {
            setUser((currentUser) =>
              currentUser?.id === updatedUser.id
                ? updatedUser
                : currentUser
            )
          }}
        />

      ) : (

        <Routes>

          <Route
            path="/sign-in"
            element={<SignIn onLogin={setUser} />}
          />

          <Route
            path="/sign-up"
            element={<SignUp />}
          />

          <Route
            path="*"
            element={<Navigate to="/sign-in" replace />}
          />

        </Routes>

      )}

    </BrowserRouter>
  )
}

export default App