import React, { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import PasswordField from './PasswordField'

function ControlledField(props) {
  const [value, setValue] = useState('')
  return (
    <PasswordField
      name='password'
      label='Contraseña'
      variant='auth-field'
      value={value}
      onChange={(event) => setValue(event.target.value)}
      {...props}
    />
  )
}

describe('PasswordField', () => {
  it('arranca oculta, asocia label e input y marca requerido', () => {
    render(<ControlledField required />)

    const input = screen.getByLabelText(/^contraseña/i)
    expect(input).toHaveAttribute('type', 'password')
    expect(input).toBeRequired()
    expect(input).toHaveClass('auth-field__input', 'auth-field__input--password')
  })

  it('alterna entre oculta y visible con el botón', async () => {
    const user = userEvent.setup()
    render(<ControlledField />)

    const input = screen.getByLabelText(/^contraseña/i)
    const toggle = screen.getByRole('button', { name: /mostrar contraseña/i })

    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await user.click(toggle)
    expect(input).toHaveAttribute('type', 'text')
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(toggle).toHaveAccessibleName(/ocultar contraseña/i)

    await user.click(toggle)
    expect(input).toHaveAttribute('type', 'password')
  })

  it('permite escribir y usa el prefijo BEM del variant', async () => {
    const user = userEvent.setup()
    render(<ControlledField variant='login-field' />)

    const input = screen.getByLabelText(/^contraseña/i)
    await user.type(input, 'secreto123')
    expect(input).toHaveValue('secreto123')
    expect(input).toHaveClass('login-field__input')
  })

  it('cada campo mantiene su propio estado de visibilidad', async () => {
    const user = userEvent.setup()
    render(
      <>
        <ControlledField name='password' label='Nueva contraseña' />
        <ControlledField name='confirm_password' label='Confirmar contraseña' />
      </>
    )

    const [first_toggle] = screen.getAllByRole('button', { name: /mostrar contraseña/i })
    await user.click(first_toggle)

    expect(screen.getByLabelText(/^nueva contraseña/i)).toHaveAttribute('type', 'text')
    expect(screen.getByLabelText(/^confirmar contraseña/i)).toHaveAttribute('type', 'password')
  })
})
