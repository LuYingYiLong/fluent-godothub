export function getGodothubWorkImageUrl(id: string, image: string): string {
  return `https://s1.godothub.com/s/pb/pbc_works_0001/${id}/${image}`
}

export function getGodothubAuthorImageUrl(id: string, avatar: string): string {
  return `https://s1.godothub.com/s/pb/_pb_users_auth_/${id}/${avatar}`
}

export function formatLocalizedDate(
  value: string,
  locale: string,
  timeZone: string = 'UTC'
): string {
  const normalizedValue = value.replace(/^(\d{4}-\d{2}-\d{2}) /, '$1T')
  const date = new Date(normalizedValue)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone
  }).format(date)
}
