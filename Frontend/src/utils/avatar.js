export const AVATAR_COLORS = [
  '#2BAC76',
  '#1264A3',
  '#E01E5A',
  '#ECB22E',
  '#611F69',
  '#E8912D',
  '#0EB07D',
  '#C239B3'
]

/**
 * Iniciales canónicas para avatares: primera y última palabra (o los dos
 * primeros caracteres si hay una sola palabra). Vacío -> "?".
 */
export function getInitials(value = '') {
  const clean_value = String(value ?? '').trim()
  if (!clean_value) {
    return '?'
  }

  const parts = clean_value.split(/\s+/).filter(Boolean)
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }

  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase()
}

/**
 * Color estable derivado del nombre (suma de charCodes % paleta).
 */
export function getAvatarColor(name = '') {
  const clean_name = String(name ?? '')
  let hash = 0
  for (let i = 0; i < clean_name.length; i++) {
    hash = (hash + clean_name.charCodeAt(i)) % AVATAR_COLORS.length
  }
  return AVATAR_COLORS[hash]
}
