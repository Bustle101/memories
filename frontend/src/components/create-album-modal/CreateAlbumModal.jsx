import { MONTHS } from '../../utils/dateUtils'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import './styles/CreateAlbumModal.css'

// Получение месяцев существующего альбома
function getAlbumMonths(album) {
  if (!album) {
    return []
  }

  return album.period
    .split('—')
    .map((value) =>
      MONTHS.find(
        (month) =>
          month.toLowerCase() === value.trim().toLowerCase()
      ) || ''
    )
}

// Получение CSS-класса в зависимости от количества строк
function getTitleClassName(lines) {
  if (lines === 2) {
    return 'modal-title-input modal-title-input--two-lines'
  }

  if (lines === 3) {
    return 'modal-title-input modal-title-input--three-lines'
  }

  return 'modal-title-input'
}

// Определение необходимого размера шрифта
function calculateTitleLines(textarea, value) {
  if (!value) {
    return 1
  }

  const measuringElement = textarea.cloneNode(false)

  measuringElement.value = value
  measuringElement.tabIndex = -1
  measuringElement.setAttribute('aria-hidden', 'true')

  Object.assign(measuringElement.style, {
    position: 'absolute',
    visibility: 'hidden',
    pointerEvents: 'none',
    width: `${textarea.getBoundingClientRect().width}px`,
    maxWidth: 'none',
    minHeight: '0',
    maxHeight: 'none',
    height: '0',
    overflow: 'hidden'
  })

  textarea.parentElement.appendChild(measuringElement)

  try {
    for (let lines = 1; lines <= 3; lines += 1) {
      measuringElement.className = getTitleClassName(lines)

      const style = window.getComputedStyle(measuringElement)
      const lineHeight = parseFloat(style.lineHeight)

      const verticalPadding =
        parseFloat(style.paddingTop) +
        parseFloat(style.paddingBottom)

      const contentHeight =
        measuringElement.scrollHeight - verticalPadding

      if (contentHeight <= lineHeight * lines + 1) {
        return lines
      }
    }

    return null
  } finally {
    measuringElement.remove()
  }
}

function CreateAlbumModal({
  isOpen,
  onClose,
  onCreate,
  editingAlbum = null
}) {
  const titleRef = useRef(null)

  const isEditing = editingAlbum !== null
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [currentYear] = useState(() => new Date().getFullYear())
  const minYear = currentYear - 100

  const yearOptions = useMemo(() => {
    const years = []

    for (let year = currentYear; year >= minYear; year -= 1) {
      years.push(year)
    }

    return years
  }, [currentYear, minYear])

  // Начальные данные при редактировании альбома

  const initialMonths = getAlbumMonths(editingAlbum)

  const initialMonthMode =
    initialMonths.length === 2 ? 'range' : 'single'

  // Состояния полей

  const [title, setTitle] = useState(
    editingAlbum?.title ?? ''
  )

  const [titleLines, setTitleLines] = useState(1)
  const [isTitleValid, setIsTitleValid] = useState(true)

  const [year, setYear] = useState(
    editingAlbum?.year ?? currentYear
  )

  const [monthMode, setMonthMode] = useState(
    initialMonthMode
  )

  const [singleMonth, setSingleMonth] = useState(
    initialMonthMode === 'single'
      ? initialMonths[0] ?? ''
      : ''
  )

  const [startMonth, setStartMonth] = useState(
    initialMonthMode === 'range'
      ? initialMonths[0]
      : ''
  )

  const [endMonth, setEndMonth] = useState(
    initialMonthMode === 'range'
      ? initialMonths[1]
      : ''
  )

  // Проверка количества строк при открытии окна
  // и изменении размера экрана

  useLayoutEffect(() => {
    if (!isOpen || !titleRef.current) {
      return
    }

    function updateTitleLines() {
      const lines = calculateTitleLines(
        titleRef.current,
        title
      )

      setTitleLines(lines ?? 3)
      setIsTitleValid(lines !== null)
    }

    updateTitleLines()

    window.addEventListener('resize', updateTitleLines)

    return () => {
      window.removeEventListener('resize', updateTitleLines)
    }
  }, [isOpen, title])

  // Проверка диапазона месяцев

  const startMonthIndex = MONTHS.indexOf(startMonth)
  const endMonthIndex = MONTHS.indexOf(endMonth)

  const isMonthRangeInvalid =
    startMonth !== '' &&
    endMonth !== '' &&
    endMonthIndex <= startMonthIndex

  const isMonthValid =
    monthMode === 'single'
      ? MONTHS.includes(singleMonth)
      : startMonthIndex >= 0 &&
        endMonthIndex >= 0 &&
        !isMonthRangeInvalid

  // Проверка возможности создания или сохранения

  const canCreate =
    title.trim().length > 0 &&
    title.trim().length <= 255 &&
    isTitleValid &&
    year >= minYear &&
    year <= currentYear &&
    isMonthValid

  // Изменение названия

  function handleTitleChange(event) {
    const nextValue = event.target.value

    const nextLineCount = calculateTitleLines(
      event.target,
      nextValue
    )

    // Не разрешаем ввод более трёх строк.
    // Если после изменения размера экрана название
    // перестало помещаться, разрешаем сокращать его.
    if (
      nextLineCount === null &&
      nextValue.length >= title.length
    ) {
      return
    }

    setTitle(nextValue)
    setTitleLines(nextLineCount ?? 3)
    setIsTitleValid(nextLineCount !== null)
  }

  // Закрытие окна при нажатии на фон

  function handleOverlayClick(event) {
    if (!saving && event.target === event.currentTarget) {
      onClose()
    }
  }

  // Создание или сохранение альбома

  async function handleCreate() {
    if (!canCreate || saving) return

    const data = {
      title: title.trim(),
      year,
      month_from: monthMode === 'single'
        ? MONTHS.indexOf(singleMonth) + 1
        : startMonthIndex + 1,
      month_to: monthMode === 'single' ? null : endMonthIndex + 1
    }

    setError('')
    setSaving(true)
    try {
      await onCreate(data)
      onClose()
    } catch (error) {
      setError(error.message)
    } finally {
      setSaving(false)
    }
  }

  if (!isOpen) {
    return null
  }

  return (
    <div
      className="modal-overlay"
      onClick={handleOverlayClick}
    >
      <div
        className="modal-window"
        role="dialog"
        aria-modal="true"
        aria-label={
          isEditing
            ? 'Редактирование альбома'
            : 'Создание альбома'
        }
      >
        <button
          className="modal-close-button"
          type="button"
          disabled={saving}
          onClick={onClose}
          aria-label="Закрыть модальное окно"
        >
          ×
        </button>

        <div className="modal-content">

          {/* Название альбома */}

          <textarea
            name="albumTitle"
            ref={titleRef}
            className={getTitleClassName(titleLines)}
            placeholder="Название"
            aria-label="Название альбома"
            aria-invalid={!isTitleValid}
            value={title}
            onChange={handleTitleChange}
            maxLength={255}
            disabled={saving}
            rows={3}
          />

          <div className="modal-fields">

            {/* Выбор года */}

            <div className="modal-field-row">
              <label
                className="modal-label"
                htmlFor="album-year"
              >
                Год:
              </label>

              <select
                id="album-year"
                className="modal-select modal-select--year"
                disabled={saving}
                value={year}
                onChange={(event) =>
                  setYear(Number(event.target.value))
                }
              >
                {yearOptions.map((yearOption) => (
                  <option
                    key={yearOption}
                    value={yearOption}
                  >
                    {yearOption}
                  </option>
                ))}
              </select>
            </div>

            {/* Выбор режима месяцев */}

            <div className="modal-field-row modal-field-row--months">

              <select
                id="month-mode"
                className="modal-select modal-select--mode"
                aria-label="Режим выбора месяцев"
                disabled={saving}
                value={monthMode}
                onChange={(event) =>
                  setMonthMode(event.target.value)
                }
              >
                <option value="single">Месяц:</option>
                <option value="range">Месяцы:</option>
              </select>

              {monthMode === 'single' ? (

                // Выбор одного месяца

                <select
                  className="modal-select modal-select--month"
                  aria-label="Месяц"
                  name="singleMonth"
                  disabled={saving}
                  value={singleMonth}
                  onChange={(event) =>
                    setSingleMonth(event.target.value)
                  }
                >
                  <option value="">Не выбран</option>

                  {MONTHS.map((month) => (
                    <option key={month} value={month}>
                      {month}
                    </option>
                  ))}
                </select>

              ) : (

                // Выбор диапазона месяцев

                <div className="modal-months-range">

                  <select
                    className="modal-select modal-select--month"
                    name="startMonth"
                    disabled={saving}
                    value={startMonth}
                    aria-label="Начальный месяц"
                    onChange={(event) => {
                      const month = event.target.value

                      setStartMonth(month)

                      if (month === '') {
                        setEndMonth('')
                      }
                    }}
                  >
                    <option value="">Не выбран</option>

                    {MONTHS.map((month) => (
                      <option key={month} value={month}>
                        {month}
                      </option>
                    ))}
                  </select>

                  <span className="modal-dash">—</span>

                  <select
                    className={`modal-select modal-select--month ${
                      isMonthRangeInvalid
                        ? 'modal-select--invalid'
                        : ''
                    }`}
                    name="endMonth"
                    value={endMonth}
                    aria-label="Конечный месяц"
                    aria-invalid={isMonthRangeInvalid}
                    disabled={saving || startMonth === ''}
                    onChange={(event) =>
                      setEndMonth(event.target.value)
                    }
                  >
                    <option value="">Не выбран</option>

                    {MONTHS.map((month, index) => (
                      <option
                        key={month}
                        value={month}
                        disabled={index <= startMonthIndex}
                      >
                        {month}
                      </option>
                    ))}
                  </select>

                </div>
              )}
            </div>
          </div>

          {/* Кнопка создания или сохранения */}

          {error && <p className="modal-error" role="alert">{error}</p>}

          <div className="modal-actions">
            <button
              className="modal-create-button"
              type="button"
              disabled={!canCreate || saving}
              onClick={handleCreate}
            >
              {saving ? 'Сохранение...' : isEditing ? 'Сохранить' : 'Создать'}
            </button>
          </div>

        </div>
      </div>
    </div>
  )
}

export default CreateAlbumModal