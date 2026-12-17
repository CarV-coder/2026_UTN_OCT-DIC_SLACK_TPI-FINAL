import React from 'react'
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import SpaceBackground from './SpaceBackground'

describe('SpaceBackground', () => {
  it('renderiza estrellas, nebulosas y aros en la variante orbit', () => {
    const { container } = render(<SpaceBackground />)
    const root = container.querySelector('.space-bg')
    expect(root).toHaveClass('space-bg--orbit')
    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelectorAll('.space-bg__stars')).toHaveLength(3)
    expect(container.querySelectorAll('.space-bg__nebula')).toHaveLength(3)
    expect(container.querySelectorAll('.space-bg__orbit')).toHaveLength(2)
    expect(container.querySelectorAll('.space-bg__glow')).toHaveLength(0)
  })

  it('renderiza halos en la variante glow y acepta className', () => {
    const { container } = render(
      <SpaceBackground variant='glow' className='brand-loader__space' />
    )
    const root = container.querySelector('.space-bg')
    expect(root).toHaveClass('space-bg--glow', 'brand-loader__space')
    expect(container.querySelectorAll('.space-bg__glow')).toHaveLength(3)
    expect(container.querySelectorAll('.space-bg__nebula')).toHaveLength(0)
  })
})
