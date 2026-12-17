import React from 'react'
import { getAvatarColor, getInitials } from '../../utils/avatar'

/*
Avatar compartido: iniciales canónicas y color derivado del nombre.
- `color`: por defecto se calcula desde `name`. Pasar `null` para no aplicar
  fondo inline (cuando el estilo del contenedor ya define un gradiente/fondo).
- Los hijos se renderizan después de las iniciales (p. ej. punto de presencia).
- Es decorativo por defecto (aria-hidden); se puede sobrescribir por props.
*/
function Avatar({ name = '', className = '', color, style, children, ...rest }) {
  const background_color = color === undefined ? getAvatarColor(name) : color
  const merged_style = {
    ...(background_color ? { backgroundColor: background_color } : null),
    ...style
  }

  return (
    <span
      className={className || undefined}
      style={Object.keys(merged_style).length > 0 ? merged_style : undefined}
      aria-hidden='true'
      {...rest}
    >
      {getInitials(name)}
      {children}
    </span>
  )
}

export default Avatar
