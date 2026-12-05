// Данные карты одной страницы. Старые страницы могут не иметь mapData.
export const EMPTY_MAP = {
  places: [],
  route: [],
  view: { center: [30, 0], zoom: 2 }
}

export function addPlace(data, place) {
  return { ...data, places: [...data.places, place] }
}

export function removePlace(data, placeId) {
  return {
    ...data,
    places: data.places.filter((place) => place.id !== placeId),
    route: data.route.filter((id) => id !== placeId)
  }
}

export function appendRoutePoint(data, placeId) {
  if (
    data.route.includes(placeId) ||
    !data.places.some((place) => place.id === placeId)
  ) {
    return data
  }

  return { ...data, route: [...data.route, placeId] }
}

// Обновление только одной карты без изменения других страниц и альбомов.
export function updatePageMap(albums, albumId, pageId, update) {
  return albums.map((album) => album.id !== albumId ? album : {
    ...album,
    pages: album.pages.map((page) => page.id !== pageId ? page : {
      ...page,
      mapData: update(page.mapData ?? EMPTY_MAP)
    })
  })
}