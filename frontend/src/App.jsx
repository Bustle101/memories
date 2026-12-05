import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'

import MainLayout from './components/layout/MainLayout'
import SignIn from './pages/sign-in/SignIn'
import SignUp from './pages/sign-up/SignUp'
import Albums from './pages/albums/Albums'
import Album from './pages/album/Album'
import Profile from './pages/profile/Profile'

import {loadAlbums,saveAlbums} from './services/albumStorage'


const AVATAR_STORAGE_KEY = 'remember_profile_avatar'

function App() {

  // Состояние альбомов
  const [albums, setAlbums] = useState(loadAlbums)

  // Обновляем альбомы на странице, если меняются данные
  useEffect(() => {
    saveAlbums(albums)
  }, [albums])

  // Состояние фотографии профиля
  const [avatar, setAvatar] = useState(() => {
    try {
      return localStorage.getItem(AVATAR_STORAGE_KEY) || ''
    } catch {
      return ''
    }
  })

  // Меняем фотографию аватарки
  function handleAvatarChange(newAvatar) {
    localStorage.setItem(
      AVATAR_STORAGE_KEY,
      newAvatar
    )

    setAvatar(newAvatar)
  }

return (
  <BrowserRouter>
    <Routes>

      <Route
        path="/"
        element={<Navigate to="/sign-in" replace />}
      />

      {/* Страницы без Header */}

      <Route
        path="/sign-in"
        element={<SignIn />}
      />

      <Route
        path="/sign-up"
        element={<SignUp />}
      />

      {/* Страницы с Header */}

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
              avatar={avatar}
              onAvatarChange={handleAvatarChange}
            />
          }
        />

      </Route>

      <Route
        path="*"
        element={<Navigate to="/albums" replace />}
      />

    </Routes>
  </BrowserRouter>
)
}

export default App