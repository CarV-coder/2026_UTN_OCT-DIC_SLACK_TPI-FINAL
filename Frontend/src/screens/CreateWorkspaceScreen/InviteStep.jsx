import React from 'react'
import { FcGoogle } from 'react-icons/fc'
import Alert from '../../components/Alert/Alert'

function InviteStep({
  inviteEmails,
  onChange,
  googleNotice,
  onShowGoogleNotice,
  inviteFeedback,
  validationError,
  error,
  loading,
  invitesAttempted,
  onSubmit,
  onSkip
}) {
  return (
    <form className='cw-form' onSubmit={onSubmit} noValidate>
      <div className='cw-invite-head'>
        <label className='cw-label' htmlFor='invite-emails'>
          Añadir compañero de equipo por correo electrónico
        </label>
        <button
          type='button'
          className='cw-google'
          onClick={onShowGoogleNotice}
        >
          <FcGoogle aria-hidden='true' />
          <span>Añadir desde contactos de Google</span>
        </button>
      </div>

      <textarea
        className='cw-textarea cw-textarea--invites'
        id='invite-emails'
        value={inviteEmails}
        onChange={onChange}
        placeholder='Ejemplo: ellis@hotmail.com, maria@hotmail.com'
        rows={4}
      />

      {googleNotice && (
        <Alert type='info'>
          La importación desde contactos de Google estará disponible próximamente.
        </Alert>
      )}

      {inviteFeedback && (
        <Alert type={inviteFeedback.type}>{inviteFeedback.message}</Alert>
      )}

      {(validationError || (error && !loading)) && (
        <Alert type='error'>{validationError || error}</Alert>
      )}

      <div className='cw-actions'>
        <button
          type='submit'
          className='cw-btn cw-btn--primary'
          disabled={!inviteEmails.trim() || loading}
          aria-busy={loading}
        >
          {loading ? (
            <>
              <span
                className='spinner spinner--sm spinner--on-brand'
                aria-hidden='true'
              />
              Enviando invitaciones…
            </>
          ) : invitesAttempted && inviteFeedback?.type === 'error' ? (
            'Continuar de todos modos'
          ) : (
            'Continuar'
          )}
        </button>
      </div>

      <button
        type='button'
        className='cw-skip'
        onClick={onSkip}
        disabled={loading}
      >
        Omitir este paso
      </button>
    </form>
  )
}

export default InviteStep
