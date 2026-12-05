import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import './styles/MediaPreview.css'

const MAX_CAPTION_LENGTH = 50

// Отображение фотографий и видео при написании поста

function MediaPreview({attachment, onRemove, onCaptionChange, disabled}) {
    const { id, file, caption } = attachment

    const [previewUrl, setPreviewUrl] = useState('')

    const captionRef = useRef(null)

    
    useLayoutEffect(() => {
        const textarea = captionRef.current

        if (!textarea) {
            return
        }

        textarea.style.height = 'auto'
        textarea.style.height = `${textarea.scrollHeight}px`
        }, [caption])

    const isImage = file.type.startsWith('image/')
    const isVideo = file.type.startsWith('video/')

    // Создание ссылки для предпросмотра файла

    useEffect(() => {
    const url = URL.createObjectURL(file)

    setPreviewUrl(url)

    return () => {
        URL.revokeObjectURL(url)
    }
    }, [file])


    return (
        <div className="media-preview">

            <div className="media-preview-container">

            {previewUrl && isImage && (
                <img
                className="media-preview-content"
                src={previewUrl}
                alt={caption || file.name}
                />
            )}

            {previewUrl && isVideo && (
                <video
                className="media-preview-content"
                src={previewUrl}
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