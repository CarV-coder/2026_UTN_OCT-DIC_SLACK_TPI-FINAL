import React from 'react'
import Alert from '../../components/Alert/Alert'
import { NAME_MAX_LENGTH } from './constants'

function NameStep({ name, onChange, validationError, onSubmit }) {
  return (
    <form className='cw-form' onSubmit={onSubmit} noValidate>
      <div className='cw-field'>
        <label className='sr-only' htmlFor='workspace-name'>
          Nombre del espacio de trabajo
        </label>
        <div className='cw-input-wrap'>
          <input
            className='cw-input'
            id='workspace-name'
            name='name'
            type='text'
            value={name}
            onChange={onChange}
            placeholder='P. ej.: Ficciones S. A.'
            autoComplete='organization'
            maxLength={NAME_MAX_LENGTH}
            required
          />
          <span className='cw-input__counter' aria-hidden='true'>
            {NAME_MAX_LENGTH - name.length}
          </span>
        </div>
      </div>

      {validationError && <Alert type='error'>{validationError}</Alert>}

      <div className='cw-actions'>
        <button
          type='submit'
          className='cw-btn cw-btn--primary'
          disabled={!name.trim()}
        >
          Continuar
        </button>
      </div>
    </form>
  )
}

export default NameStep
