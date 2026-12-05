const STORAGE_KEY = 'remember_albums'


// Загрузка альбомов пользователя

export function loadAlbums(userId) {

  try {

    const savedAlbums = localStorage.getItem(
      `${STORAGE_KEY}_${userId}`
    )

    if (!savedAlbums) {
      return []
    }

    const albums = JSON.parse(savedAlbums)

    if (!Array.isArray(albums)) {
      return []
    }

    return albums.map((album) => ({
      ...album,
      pages: Array.isArray(album.pages)
        ? album.pages
        : [
            {
              id: `${album.id}-page-1`,
              title: 'Страница 1'
            }
          ]
    }))

  } catch (error) {

    console.error('Ошибка загрузки альбомов:', error)
    return []

  }
}


// Сохранение альбомов пользователя

export function saveAlbums(albums, userId) {

  try {

    localStorage.setItem(
      `${STORAGE_KEY}_${userId}`,
      JSON.stringify(albums)
    )

  } catch (error) {

    console.error('Ошибка сохранения альбомов:', error)

  }
}