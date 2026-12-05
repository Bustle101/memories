const STORAGE_KEY = 'remember_albums'

// Загрузка альбомов
export function loadAlbums() {
  try {
    const savedAlbums = localStorage.getItem(STORAGE_KEY)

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

// Сохранение альбомов
export function saveAlbums(albums) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(albums)
    )
  } catch (error) {
    console.error('Ошибка сохранения альбомов:', error)
  }
}