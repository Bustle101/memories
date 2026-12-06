import { useEffect, useLayoutEffect, useRef } from 'react'

import './styles/MediaPreview.css'

const MAX_CAPTION_LENGTH = 50

// Отображение фотографий и видео при написании поста

function MediaPreview({attachment, onRemove, onCaptionChange, disabled}) {
    const { id, file, caption, url, name, mediaType } = attachment

    const mediaRef = useRef(null)

    const captionRef = useRef(null)

    
    useLayoutEffect(() => {
        const textarea = captionRef.current

        if (!textarea) {
            return
        }

        textarea.style.height = 'auto'
        textarea.style.height = `${textarea.scrollHeight}px`
        }, [caption])

    const isImage = file
      ? file.type.startsWith('image/')
      : mediaType === 'image' || mediaType === 'gif'
    const isVideo = file
      ? file.type.startsWith('video/')
      : mediaType === 'video'

    // Создание ссылки для предпросмотра файла
    useEffect(() => {
    if (!file || !mediaRef.current) {
        return
    }

    const element = mediaRef.current
    const objectUrl = URL.createObjectURL(file)

    element.src = objectUrl

    return () => {
        if (element.getAttribute('src') === objectUrl) {
        element.removeAttribute('src')
        }

        URL.revokeObjectURL(objectUrl)
    }
    }, [file])


    return (
        <div className="media-preview">

            <div className="media-preview-container">

            {(file || url) && isImage && (
            <img
                ref={mediaRef}
                className="media-preview-content"
                src={file ? undefined : url}
                alt={caption || file?.name || name}
            />
            )}

            {(file || url) && isVideo && (
            <video
                ref={mediaRef}
                className="media-preview-content"
                src={file ? undefined : url}
                controls
                preload="metadata"
            />
            )}

            {/* Удаление файла */}

            <button
                className="media-preview-remove"
                type="button"
                disabled={disabled}
                onClick={() => onRemove(id)}
                aria-label="Удалить вложение"
                title="Удалить вложение"
            >
                ×
            </button>

            </div>

            {/* Подпись */}

            <textarea
                name={`caption-${id}`}
                ref={captionRef}
                className="media-preview-caption"
                placeholder="Подпись"
                aria-label="Подпись к вложению"
                value={caption}
                maxLength={MAX_CAPTION_LENGTH}
                disabled={disabled}
                rows={1}
                onChange={(event) =>
                    onCaptionChange(id, event.target.value)
                }
            />

        </div>
    )
}

export default MediaPreview