import React from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Avatar from './Avatar'
import { getAvatarColor } from '../../utils/avatar'

describe('Avatar', () => {
  it('muestra las iniciales canónicas y el color derivado del nombre', () => {
    render(<Avatar name='Ana María López' data-testid='avatar' />)

    const avatar = screen.getByTestId('avatar')
    expect(avatar).toHaveTextContent('AL')
    expect(avatar).toHaveAttribute('aria-hidden', 'true')
    expect(avatar).toHaveStyle({
      backgroundColor: getAvatarColor('Ana María López')
    })
  })

  it('omite el fondo inline cuando color es null', () => {
    render(<Avatar name='Ana' color={null} data-testid='avatar' />)
    expect(screen.getByTestId('avatar').style.backgroundColor).toBe('')
  })

  it('aplica un color explícito y renderiza hijos', () => {
    render(
      <Avatar name='Ana' color='#123456' data-testid='avatar'>
        <span data-testid='dot' />
      </Avatar>
    )

    expect(screen.getByTestId('avatar')).toHaveStyle({ backgroundColor: '#123456' })
    expect(screen.getByTestId('dot')).toBeInTheDocument()
  })
})
