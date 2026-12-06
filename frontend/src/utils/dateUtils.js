export const MONTHS = [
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

// Форматирование даты
export function formatDate(date) {
  const day = String(date.day).padStart(2, '0')
  const month = String(date.month).padStart(2, '0')

  return `${day}.${month}.${date.year}`
}