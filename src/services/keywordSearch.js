const MONTHS = [
  'январь', 'февраль', 'март', 'апрель', 'май', 'июнь',
  'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'
]

// обрабатываем текст запроса
function normalize(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .trim()
}

// Все слова запроса должны встречаться в доступных текстовых полях
export function matchesKeywords(query, fields) {
  const normalizedQuery = normalize(query)

  if (!normalizedQuery) {
    return true
  }

  const keywords = normalizedQuery.split(/\s+/)
  const searchableText = fields.map(normalize).join(' ')

  return keywords.every((keyword) => searchableText.includes(keyword))
}

// Совпадение по данным альбома
export function matchesAlbum(album, query) {
  return matchesKeywords(query, [album.title, album.year, album.period])
}

// Совпадение по тексту поста, дате и подписям к вложениям
export function matchesPost(post, query) {
  const { day, month, year } = post.date ?? {}
  const date = day != null && month != null && year != null
    ? `${String(day).padStart(2, '0')}.${String(month).padStart(2, '0')}.${year}`
    : ''

  return matchesKeywords(query, [
    post.text,
    date,
    day,
    month,
    year,
    MONTHS[Number(month) - 1],
    ...(post.attachments ?? []).map((attachment) => attachment.caption)
  ])
}
