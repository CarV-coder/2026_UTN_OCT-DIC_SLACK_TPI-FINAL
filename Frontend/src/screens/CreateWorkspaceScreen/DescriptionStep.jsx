import React from 'react'
import Alert from '../../components/Alert/Alert'
import { DESCRIPTION_MAX_LENGTH } from './constants'

function DescriptionStep({
  description,
  onChange,
  validationError,
  error,
  loading,
  onSubmit
}) {
  return (
    <form className='cw-form' onSubmit={onSubmit} noValidate>
      <div className='cw-field'>
        <label className='cw-label' htmlFor='workspace-description'>
          Descripción <span>(opcional)</span>
        </label>
        <textarea
          className='cw-textarea cw-textarea--description'
          id='workspace-description'
          name='description'
          value={description}
          onChange={onChange}
          maxLength={DESCRIPTION_MAX_LENGTH}
          rows={4}
          placeholder='P. ej.: El espacio del equipo de producto para coordinarnos día a día.'
        />
        <span className='cw-counter'>
          {description.length}/{DESCRIPTION_MAX_LENGTH}
        </span>
      </div>

      {(validationError || (error && !loading)) && (
        <Alert type='error'>{validationError || error}</Alert>
      )}

      <div className='cw-actions'>
        <button
          type='submit'
          className='cw-btn cw-btn--primary'
          disabled={loading}
          aria-busy={loading}
        >
          {loading ? (
            <>
              <span
                className='spinner spinner--sm spinner--on-brand'
                aria-hidden='true'
              />
              Creando espacio…
            </>
          ) : (
            'Continuar'
          )}
        </button>
      </div>
    </form>
  )
}

export default DescriptionStep
