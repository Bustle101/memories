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
