import { useState, useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker, useMapEvents } from 'react-leaflet'

import L from 'leaflet'

import 'leaflet/dist/leaflet.css'
import './styles/AlbumMap.css'

import { addPlace, removePlace, appendRoutePoint } from './mapData'
import { getMap, saveMap } from '../../../../services/mapApi'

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


function AlbumMap({ pageId }) {
  const mapRef = useRef(null)
  const savingRef = useRef(false)

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  const [isAdding, setIsAdding] = useState(false)
  const [point, setPoint] = useState(null)
  const [name, setName] = useState('')

  // Получение карты при открытии страницы
  useEffect(() => {
    const controller = new AbortController()

    getMap(pageId, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setData(result)
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [pageId, retry])

  function retryLoading() {
    setError('')
    setLoading(true)
    setRetry((value) => value + 1)
  }

  // Инициализация карты после загрузки данных
  if (loading || !data) {
    return (
      <section className="album-map" aria-label="Карта посещённых мест">
        <h2 className="album-map-title">Карта мест</h2>
        {loading ? (
          <p role="status">Загрузка карты...</p>
        ) : (
          <>
            <p className="album-map-error" role="alert">{error}</p>
            <button type="button" className="album-map-button" onClick={retryLoading}>
              Повторить
            </button>
          </>
        )}
      </section>
    )
  }

  const { places, route, view } = data

  const routePlaces = route
    .map((id) => places.find((place) => place.id === id))
    .filter(Boolean)

  // Сохранение только по явному действию пользователя
  async function handleSave(update) {
    if (savingRef.current) return false

    const map = mapRef.current
    if (!map) return false

    savingRef.current = true
    setSaving(true)
    setError('')

    try {
      const center = map.wrapLatLng(map.getCenter())
      const nextData = {
        ...update(data),
        view: {
          center: [Math.max(-90, Math.min(90, center.lat)), center.lng],
          zoom: map.getZoom()
        }
      }

      const savedMap = await saveMap(pageId, nextData)
      setData(savedMap)
      return true
    } catch (error) {
      setError(error.message)
      return false
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  function cancelAdding() {
    setIsAdding(false)
    setPoint(null)
    setName('')
  }

  async function handleAddPlace(event) {
    event.preventDefault()

    if (!point || !name.trim() || savingRef.current) return

    const place = {
      id: crypto.randomUUID(),
      name: name.trim(),
      description: '',
      ...point
    }

    if (await handleSave((previous) => addPlace(previous, place))) {
      cancelAdding()
    }
  }

  function handleDeletePlace(place) {
    if (savingRef.current) return
    if (!window.confirm(`Удалить место «${place.name}»?`)) return

    handleSave((previous) => removePlace(previous, place.id))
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
          disabled={saving}
          onClick={() =>
            isAdding ? cancelAdding() : setIsAdding(true)
          }
        >
          {isAdding ? 'Отмена' : '+ Добавить место'}
        </button>

      </div>

      {error && (
        <p className="album-map-error" role="alert">{error}</p>
      )}

      {saving && (
        <p className="album-map-hint" role="status">Сохранение карты...</p>
      )}

      {isAdding && (
        <p className="album-map-hint" role="status">
          Нажмите на карту, чтобы выбрать место.
        </p>
      )}

      <MapContainer
        ref={mapRef}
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
          isAdding={isAdding && !saving}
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
                  disabled={saving || route.includes(place.id)}
                  onClick={() =>
                    handleSave((previous) =>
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
                  disabled={saving}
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
              disabled={saving}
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
            disabled={saving || !name.trim()}
          >
            {saving ? 'Сохранение...' : 'Сохранить'}
          </button>

        </form>
      )}

      <div className="album-map-position-actions">
        <button
          type="button"
          className="album-map-button"
          disabled={saving}
          onClick={() => handleSave((previous) => previous)}
        >
          Сохранить положение карты
        </button>
      </div>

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
              disabled={saving}
              onClick={() =>
                handleSave((previous) => ({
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
              disabled={saving}
              onClick={() =>
                handleSave((previous) => ({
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