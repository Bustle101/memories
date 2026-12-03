import { useLayoutEffect, useRef, useState } from 'react'

import MediaPreview from './components/media-preview/MediaPreview'

import './styles/CreatePost.css'

// Создание поста

const MAX_TEXT_LENGTH = 600
const MAX_ATTACHMENTS = 4

const MONTHS = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь'
]

// Получение текущей даты

function getCurrentDate() {
  const today = new Date()

  return {
    day: today.getDate(),
    month: today.getMonth() + 1,
    year: today.getFullYear()
  }
}

// Получение количества дней в месяце

function getDaysInMonth(year, month) {
  return new Date(year, month, 0).getDate()
}

// Форматирование даты

function formatDate(date) {
  const day = String(date.day).padStart(2, '0')
  const month = String(date.month).padStart(2, '0')

  return `${day}.${month}.${date.year}`
}

function CreatePost({ onAddPost, editingPost = null, onCancel }) {
  const isEditing = editingPost !== null

  const fileInputRef = useRef(null)
  const textInputRef = useRef(null)

  // Состояния полей

  const [text, setText] = useState(
    editingPost?.text ?? ''
  )

  const [files, setFiles] = useState(() =>
    (editingPost?.attachments ?? []).map(
      (attachment, index) => ({
        id: attachment.id ??
          `${editingPost.id}-attachment-${index}`,
        file: attachment.file ?? attachment,
        caption: attachment.caption ?? ''
      })
    )
  )

  const [date, setDate] = useState(() =>
    editingPost?.date
      ? { ...editingPost.date }
      : getCurrentDate()
  )

  const [isDateOpen, setIsDateOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')

  const currentYear = new Date().getFullYear()
  const minYear = currentYear - 100

  const daysInMonth = getDaysInMonth(
    date.year,
    date.month
  )

  const yearOptions = Array.from(
    { length: currentYear - minYear + 1 },
    (_, index) => currentYear - index
  )

  const dayOptions = Array.from(
    { length: daysInMonth },
    (_, index) => index + 1
  )

  // Проверка возможности сохранения

  const canAddPost =
    text.length <= MAX_TEXT_LENGTH &&
    (text.trim().length > 0 || files.length > 0)

  // Автоматическое изменение высоты текстового поля

  useLayoutEffect(() => {
    const textarea = textInputRef.current

    if (!textarea) {
      return
    }

    textarea.style.height = 'auto'
    textarea.style.height = `${textarea.scrollHeight}px`
  }, [text])

  // Изменение даты

  function handleDateChange(field, value) {
    setDate((previousDate) => {
      const nextDate = {
        ...previousDate,
        [field]: Number(value)
      }

      const maxDay = getDaysInMonth(
        nextDate.year,
        nextDate.month
      )

      return {
        ...nextDate,
        day: Math.min(nextDate.day, maxDay)
      }
    })
  }

  // Добавление файлов

  function handleFileChange(event) {
    const selectedFiles = Array.from(
      event.target.files
    )

    event.target.value = ''

    if (selectedFiles.length === 0) {
      return
    }

    const mediaFiles = selectedFiles.filter(
      (file) =>
        file.type.startsWith('image/') ||
        file.type.startsWith('video/')
    )

    const availableSlots =
      MAX_ATTACHMENTS - files.length

    const newAttachments = mediaFiles
      .slice(0, availableSlots)
      .map((file) => ({
        id: crypto.randomUUID(),
        file: file,
        caption: ''
      }))

    setFiles((previousFiles) => [
      ...previousFiles,
      ...newAttachments
    ].slice(0, MAX_ATTACHMENTS))

    if (mediaFiles.length > availableSlots) {
      setMessage('Можно добавить не более 4 вложений')
    } else if (mediaFiles.length !== selectedFiles.length) {
      setMessage('Можно добавлять только фото и видео')
    } else {
      setMessage('')
    }
  }

  // Удаление прикреплённого файла

  function handleRemoveFile(attachmentId) {
    setFiles((previousFiles) =>
      previousFiles.filter(
        (attachment) =>
          attachment.id !== attachmentId
      )
    )

    setMessage('')
  }

  // Создание или редактирование воспоминания

  async function handleSubmit(event) {
    event.preventDefault()

    if (!canAddPost || isSaving) {
      return
    }

    const post = {
      ...editingPost,
      id: editingPost?.id ?? crypto.randomUUID(),
      text: text.trim(),
      date: { ...date },
      attachments: [...files]
    }

    setIsSaving(true)
    setMessage('')

    try {
      await onAddPost(post)

      if (!isEditing) {
        setText('')
        setFiles([])
        setDate(getCurrentDate())
        setIsDateOpen(false)

        setMessage('Воспоминание добавлено')
      }

    } catch (error) {
      console.error('Ошибка сохранения поста:', error)

      setMessage(
        'Не удалось сохранить воспоминание'
      )
    } finally {
      setIsSaving(false)
    }
  }

  // Изменение подписи к вложению

  function handleCaptionChange(attachmentId, caption) {
    setFiles((previousFiles) =>
      previousFiles.map((attachment) =>
        attachment.id === attachmentId
          ? {
            ...attachment,
            caption: caption
          }
          : attachment
      )
    )
  }

  return (
    <form
      className="create-post"
      onSubmit={handleSubmit}
    >

      <div className="create-post-main">

        {/* Добавление фотографий и видео */}

        <input
          name="attachments"
          aria-label="Фото или видео"
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          multiple
          hidden
          disabled={
            isSaving ||
            files.length >= MAX_ATTACHMENTS
          }
          onChange={handleFileChange}
        />

        <button
          className="create-post-button"
          type="button"
          disabled={
            isSaving ||
            files.length >= MAX_ATTACHMENTS
          }
          onClick={() => fileInputRef.current?.click()}
          aria-label="Добавить фото или видео"
          title="Добавить фото или видео"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect
              x="3"
              y="3"
              width="18"
              height="18"
              rx="2"
            />

            <circle cx="8" cy="8" r="2" />

            <path d="M3 17L9 11L14 16L17 13L21 17" />
          </svg>
        </button>

        {/* Текст воспоминания */}

        <textarea
          name="postText"
          ref={textInputRef}
          className="create-post-input"
          placeholder="Напишите свои воспоминания"
          aria-label="Текст воспоминания"
          value={text}
          maxLength={MAX_TEXT_LENGTH}
          disabled={isSaving}
          onChange={(event) => {
            setText(event.target.value)
            setMessage('')
          }}
          rows={2}
        />

        {/* Добавление или отмена редактирования */}

        {isEditing ? (

          // Крестик отмены редактирования

          <button
            className="create-post-button create-post-cancel-button"
            type="button"
            disabled={isSaving}
            onClick={onCancel}
            aria-label="Отменить редактирование"
            title="Отменить редактирование"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 4L20 20" />
              <path d="M20 4L4 20" />
            </svg>
          </button>

        ) : (

          // Кнопка добавления воспоминания

          <button
            className="create-post-button"
            type="submit"
            disabled={!canAddPost || isSaving}
            aria-label="Добавить воспоминание"
            title="Добавить воспоминание"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M12 4V20M4 12H20" />
            </svg>
          </button>

        )}

      </div>

      {/* Дата воспоминания */}

      <div className="create-post-footer">

        <div className="create-post-footer-info">

          <span
            className={`create-post-counter ${text.length >= MAX_TEXT_LENGTH
                ? 'create-post-counter--limit'
                : ''
              }`}
          >
            {text.length} / {MAX_TEXT_LENGTH}
          </span>

          <span
            className="create-post-message"
            role="status"
          >
            {isSaving ? 'Сохранение...' : message}
          </span>

        </div>

        <button
          className="create-post-date"
          type="button"
          disabled={isSaving}
          onClick={() => setIsDateOpen(!isDateOpen)}
          aria-expanded={isDateOpen}
          title="Изменить дату"
        >
          {formatDate(date)}
        </button>

      </div>

      {/* Редактирование даты */}

      {isDateOpen && (
        <div className="create-post-date-picker">

          <select
            name="postDay"
            value={date.day}
            disabled={isSaving}
            aria-label="День"
            onChange={(event) =>
              handleDateChange('day', event.target.value)
            }
          >
            {dayOptions.map((day) => (
              <option key={day} value={day}>
                {day}
              </option>
            ))}
          </select>

          <select
            name="postMonth"
            value={date.month}
            disabled={isSaving}
            aria-label="Месяц"
            onChange={(event) =>
              handleDateChange('month', event.target.value)
            }
          >
            {MONTHS.map((month, index) => (
              <option key={month} value={index + 1}>
                {month}
              </option>
            ))}
          </select>

          <select
            name="postYear"
            value={date.year}
            disabled={isSaving}
            aria-label="Год"
            onChange={(event) =>
              handleDateChange('year', event.target.value)
            }
          >
            {yearOptions.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>

          <button
            className="create-post-date-done"
            type="button"
            disabled={isSaving}
            onClick={() => setIsDateOpen(false)}
          >
            Готово
          </button>

        </div>
      )}

      {/* Предпросмотр прикреплённых файлов */}

      {files.length > 0 && (
        <div className="create-post-attachments">

          <div className="create-post-files">

            {files.map((attachment) => (
              <MediaPreview
                key={attachment.id}
                attachment={attachment}
                onRemove={handleRemoveFile}
                onCaptionChange={handleCaptionChange}
                disabled={isSaving}
              />
            ))}

          </div>

          <div className="create-post-files-counter">
            {files.length} / {MAX_ATTACHMENTS}
          </div>

        </div>
      )}

      {/* Сохранение изменений */}

      {isEditing && (
        <div className="create-post-edit-actions">

          <button
            className="create-post-save-button"
            type="submit"
            disabled={!canAddPost || isSaving}
          >
            {isSaving ? 'Сохранение...' : 'Сохранить'}
          </button>

        </div>
      )}

    </form>
  )
}

export default CreatePost