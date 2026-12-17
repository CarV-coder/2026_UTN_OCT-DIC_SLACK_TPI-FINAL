import { describe, expect, it } from 'vitest'
import { AVATAR_COLORS, getAvatarColor, getInitials } from './avatar'

describe('getInitials', () => {
  it('usa primera y última palabra cuando hay varias', () => {
    expect(getInitials('Ana María López')).toBe('AL')
    expect(getInitials('Juan Pérez')).toBe('JP')
  })

  it('usa los dos primeros caracteres cuando hay una sola palabra', () => {
    expect(getInitials('Carlos')).toBe('CA')
    expect(getInitials('ana')).toBe('AN')
  })

  it('devuelve "?" para valores vacíos o inválidos', () => {
    expect(getInitials('')).toBe('?')
    expect(getInitials('   ')).toBe('?')
    expect(getInitials(null)).toBe('?')
    expect(getInitials(undefined)).toBe('?')
  })

  it('normaliza espacios múltiples', () => {
    expect(getInitials('  Ana   María   López  ')).toBe('AL')
  })
})

describe('getAvatarColor', () => {
  it('devuelve siempre un color de la paleta', () => {
    expect(AVATAR_COLORS).toContain(getAvatarColor('Ana'))
    expect(AVATAR_COLORS).toContain(getAvatarColor(''))
  })

  it('es estable para el mismo nombre', () => {
    expect(getAvatarColor('Carlos')).toBe(getAvatarColor('Carlos'))
  })

  it('reparte nombres distintos en colores de la paleta', () => {
    const names = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elena', 'Fabián']
    const colors = names.map((name) => getAvatarColor(name))
    expect(new Set(colors).size).toBeGreaterThan(1)
  })
})
