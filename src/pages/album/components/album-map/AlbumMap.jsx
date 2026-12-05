import { useState, useEffect} from 'react'
import {MapContainer, TileLayer, Marker, Popup ,Polyline, CircleMarker, useMapEvents} from 'react-leaflet'

import L from 'leaflet'

import 'leaflet/dist/leaflet.css'
import './styles/AlbumMap.css'

import { EMPTY_MAP, addPlace, removePlace, appendRoutePoint} from './mapData'

// Отображение карты

const placeIcon = L.divIcon({
  className: 'album-map-marker',
  html: '<div class="album-map-pin"></div>',
  iconSize: [28, 36],
  iconAnchor: [14, 36],
  popupAnchor: [0, -36]
})

// Получение координат выбранной точки
// и текущего положения карты
function MapEvents({ isAdding, onSelectPoint }) {
  const map = useMapEvents({
    click(event) {
      if (!isAdding) return

      const { lat, lng } = map.wrapLatLng(event.latlng)

      onSelectPoint({
        latitude: lat,
        longitude: lng
      })
    }
  })

  return null
}


function AlbumMap({ mapData, onChange }) {
  const data = mapData ?? EMPTY_MAP

  const { places, route, view } = data
  const [isAdding, setIsAdding] = useState(false)
  const [point, setPoint] = useState(null)
  const [name, setName] = useState('')

  const routePlaces = route
    .map((id) => places.find((place) => place.id === id))
    .filter(Boolean)

  function cancelAdding() {
    setIsAdding(false)
    setPoint(null)
    setName('')
  }

  function handleAddPlace(event) {
    event.preventDefault()

    console.log('Нажата кнопка сохранения')

    if (!point || !name.trim()) {
        console.warn('Не указаны координаты или название')
        return
    }

    const place = {
        id: crypto.randomUUID(),
        name: name.trim(),
        ...point
    }

    console.log('Новое место:', place)

    onChange((previous) => addPlace(previous, place))

    cancelAdding()
  }

  function handleDeletePlace(place) {
    if (!window.confirm(`Удалить место «${place.name}»?`)) return

    onChange((previous) => removePlace(previous, place.id))
  }

  return (
    <section
      className="album-map"
      aria-label="Карта посещённых мест"
    >
      <div className="album-map-header">

        <h2 className="album-map-title">
          Карта мест
        </h2>

        <button
          type="button"
          className="album-map-button"
          aria-pressed={isAdding}
          onClick={() =>
            isAdding ? cancelAdding() : setIsAdding(true)
          }
        >
          {isAdding ? 'Отмена' : '+ Добавить место'}
        </button>

      </div>

      {isAdding && (
        <p className="album-map-hint" role="status">
          Нажмите на карту, чтобы выбрать место.
        </p>
      )}

      <MapContainer
        center={view.center}
        zoom={view.zoom}
        minZoom={2}
        maxZoom={19}
        scrollWheelZoom={false}
        className={`album-map-container${isAdding
          ? ' album-map-container--adding'
          : ''}`}
      >

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        <MapEvents
          isAdding={isAdding}
          onSelectPoint={setPoint}
        />

        {routePlaces.length >= 2 && (
          <Polyline
            positions={routePlaces.map(
              ({ latitude, longitude }) => [
                latitude,
                longitude
              ]
            )}
            pathOptions={{
              color: '#356ba6',
              weight: 4
            }}
            interactive={false}
          />
        )}

        {places.map((place) => (
          <Marker
            key={place.id}
            position={[place.latitude, place.longitude]}
            icon={placeIcon}
            alt={place.name}
          >

            <Popup>
              <div className="album-map-popup">

                <strong>{place.name}</strong>

                <span>
                  {place.latitude.toFixed(5)},
                  {' '}
                  {place.longitude.toFixed(5)}
                </span>

                <button
                  type="button"
                  className="album-map-button"
                  disabled={route.includes(place.id)}
                  onClick={() =>
                    onChange((previous) =>
                      appendRoutePoint(previous, place.id)
                    )
                  }
                >
                  {route.includes(place.id)
                    ? `В маршруте: ${route.indexOf(place.id) + 1}`
                    : 'Добавить в маршрут'}
                </button>

                <button
                  type="button"
                  className="album-map-button album-map-button--delete"
                  onClick={() => handleDeletePlace(place)}
                >
                  Удалить место
                </button>

              </div>
            </Popup>

          </Marker>
        ))}

        {point && (
          <CircleMarker
            center={[point.latitude, point.longitude]}
            radius={8}
            pathOptions={{
              color: '#356ba6',
              fillOpacity: 0.6
            }}
            interactive={false}
          />
        )}

      </MapContainer>

      {isAdding && point && (
        <form
          className="album-map-form"
          onSubmit={handleAddPlace}
        >

          <label className="album-map-field">
            Название места

            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={255}
              placeholder="Например, музей"
              required
            />

          </label>

          <span className="album-map-coordinates">
            {point.latitude.toFixed(5)},
            {' '}
            {point.longitude.toFixed(5)}
          </span>

          <button
            type="submit"
            className="album-map-button"
            disabled={!name.trim()}
          >
            Сохранить
          </button>

        </form>
      )}

      <div className="album-map-route">

        <p className="album-map-hint">
          {routePlaces.length > 0
            ? 'Маршрут: ' + routePlaces
                .map((place) => place.name)
                .join(' → ')
            : 'Чтобы создать маршрут, нажимайте на метки и добавляйте их в нужном порядке.'}
        </p>

        {route.length > 0 && (
          <div className="album-map-route-actions">

            <button
              type="button"
              className="album-map-button"
              onClick={() =>
                onChange((previous) => ({
                  ...previous,
                  route: previous.route.slice(0, -1)
                }))
              }
            >
              Убрать последнюю точку
            </button>

            <button
              type="button"
              className="album-map-button"
              onClick={() =>
                onChange((previous) => ({
                  ...previous,
                  route: []
                }))
              }
            >
              Очистить маршрут
            </button>

          </div>
        )}

      </div>

    </section>
  )
}

export default AlbumMap