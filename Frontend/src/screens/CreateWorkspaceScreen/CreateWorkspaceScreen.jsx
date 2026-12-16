import React, { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import {
  FaAngleDown,
  FaAngleRight,
  FaArrowLeft,
  FaCommentDots,
  FaEllipsis,
  FaFolder,
  FaGear,
  FaHashtag,
  FaHouse,
  FaPlus,
  FaUser,
  FaUserGroup
} from 'react-icons/fa6'
import { FcGoogle } from 'react-icons/fc'
import useForm from '../../hooks/useForm'
import useRequest from '../../hooks/useRequest'
import { createWorkspace } from '../../services/workspaceService'
import { inviteMember } from '../../services/memberService'
import { getCurrentUserFromToken } from '../../utils/authToken'
import Alert from '../../Components/Alert/Alert'
import './CreateWorkspaceScreen.css'

const NAME_MAX_LENGTH = 30
const DESCRIPTION_MAX_LENGTH = 255
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const REDIRECT_DELAY_MS = 900

const INITIAL_FORM_STATE = { name: '', description: '' }

const STEP_COPY = {
  1: {
    title: 'Asigna un nombre a tu espacio de trabajo de Slack',
    subtitle:
      'Elige algo que tu equipo reconozca fácilmente, como el nombre de la empresa o del equipo. Puedes modificarlo cuando quieras.'
  },
  2: {
    title: 'Describe tu espacio de trabajo',
    subtitle:
      'Una descripción breve ayuda a tu equipo a entender de qué se trata. Es opcional y puedes cambiarla cuando quieras.'
  },
  3: {
    title: 'Invita a tus compañeros de equipo',
    subtitle:
      'Slack es mejor si se comparte. Añade a tus colaboradores más estrechos.'
  }
}

function getInitials(value = '') {
  const words = value.trim().split(/\s+/).filter(Boolean)
  if (!words.length) {
    return ''
  }
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()
}

function parseEmails(raw_value = '') {
  return [
    ...new Set(
      raw_value
        .split(/[\s,;]+/)
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean)
    )
  ]
}

function CreateWorkspaceScreen() {
  const [currentUser] = useState(() => getCurrentUserFromToken())
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { formState, handleChangeInput } = useForm(INITIAL_FORM_STATE)
  const [step, setStep] = useState(1)
  const [inviteEmails, setInviteEmails] = useState('')
  const [workspaceId, setWorkspaceId] = useState(null)
  const [invitesAttempted, setInvitesAttempted] = useState(false)
  const [validationError, setValidationError] = useState(null)
  const [inviteFeedback, setInviteFeedback] = useState(null)
  const [googleNotice, setGoogleNotice] = useState(false)

  const createRequest = useRequest()
  const inviteRequest = useRequest()

  const headingRef = useRef(null)
  const redirectTimeoutRef = useRef(null)
  const previewRef = useRef(null)
  const navigate = useNavigate()

  const previewName = formState.name.trim() || 'Tu espacio de trabajo'
  const previewUserName = currentUser?.name?.trim() || 'Tu nombre'
  const workspaceInitial = previewName.charAt(0).toUpperCase()
  const userInitials = getInitials(currentUser?.name || '')

  const from_workspace_id = searchParams.get('fromWorkspace')
  const from_workspace_name = location.state?.fromWorkspaceName
  const return_to = from_workspace_id
    ? `/workspace/${encodeURIComponent(from_workspace_id)}`
    : '/home'
  const return_label = from_workspace_id
    ? from_workspace_name
      ? `Volver a ${from_workspace_name}`
      : 'Volver al espacio de trabajo'
    : 'Volver a mis espacios de trabajo'

  useEffect(() => {
    if (step > 1) {
      headingRef.current?.focus()
    }
  }, [step])

  useEffect(() => {
    return () => {
      if (redirectTimeoutRef.current) {
        clearTimeout(redirectTimeoutRef.current)
      }
    }
  }, [])

  /*
    Parallax decorativo de la vista previa: mueve halos y orbes unos pocos
    píxeles siguiendo al puntero. Solo se activa con mouse (pointer: fine) y
    sin movimiento reducido; en táctil y mobile no registra nada.
  */
  useEffect(() => {
    const preview = previewRef.current

    if (!preview || typeof window === 'undefined') {
      return undefined
    }

    const finePointer = window.matchMedia('(pointer: fine)')
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    let frame_id = 0
    let target_x = 0
    let target_y = 0
    let current_x = 0
    let current_y = 0

    const can_animate = () => finePointer.matches && !reducedMotion.matches

    const render = () => {
      current_x += (target_x - current_x) * 0.14
      current_y += (target_y - current_y) * 0.14

      preview.style.setProperty('--cw-px', current_x.toFixed(4))
      preview.style.setProperty('--cw-py', current_y.toFixed(4))

      if (Math.abs(target_x - current_x) + Math.abs(target_y - current_y) > 0.002) {
        frame_id = window.requestAnimationFrame(render)
      } else {
        current_x = target_x
        current_y = target_y
        preview.style.setProperty('--cw-px', current_x.toFixed(4))
        preview.style.setProperty('--cw-py', current_y.toFixed(4))
        frame_id = 0
      }
    }

    const start = () => {
      if (!frame_id) {
        frame_id = window.requestAnimationFrame(render)
      }
    }

    const handlePointerMove = (event) => {
      if (!can_animate()) {
        return
      }

      const rect = preview.getBoundingClientRect()

      if (!rect.width || !rect.height) {
        return
      }

      target_x = ((event.clientX - rect.left) / rect.width - 0.5) * 2
      target_y = ((event.clientY - rect.top) / rect.height - 0.5) * 2
      start()
    }

    const handlePointerLeave = () => {
      target_x = 0
      target_y = 0
      start()
    }

    preview.addEventListener('pointermove', handlePointerMove)
    preview.addEventListener('pointerleave', handlePointerLeave)
    preview.addEventListener('pointercancel', handlePointerLeave)

    return () => {
      preview.removeEventListener('pointermove', handlePointerMove)
      preview.removeEventListener('pointerleave', handlePointerLeave)
      preview.removeEventListener('pointercancel', handlePointerLeave)

      if (frame_id) {
        window.cancelAnimationFrame(frame_id)
      }
    }
  }, [])

  function goToWorkspace() {
    if (redirectTimeoutRef.current) {
      clearTimeout(redirectTimeoutRef.current)
      redirectTimeoutRef.current = null
    }

    if (!workspaceId) {
      setStep(1)
      return
    }

    navigate(`/workspace/${workspaceId}`, { replace: true })
  }

  function handleNameStep(event) {
    event.preventDefault()

    const trimmed_name = formState.name.trim()

    if (!trimmed_name) {
      setValidationError('El nombre del espacio de trabajo es requerido')
      return
    }

    if (trimmed_name.length > NAME_MAX_LENGTH) {
      setValidationError(`El nombre no puede superar los ${NAME_MAX_LENGTH} caracteres`)
      return
    }

    setValidationError(null)
    setStep(2)
  }

  function handleDescriptionChange(event) {
    handleChangeInput(event)

    if (validationError) {
      setValidationError(null)
    }

    if (createRequest.error && !createRequest.loading) {
      createRequest.reset()
    }
  }

  async function handleDescriptionStep(event) {
    event.preventDefault()

    const trimmed_name = formState.name.trim()

    if (!trimmed_name) {
      setValidationError('El nombre del espacio de trabajo es requerido')
      setStep(1)
      return
    }

    setValidationError(null)

    const result = await createRequest.sendRequest((signal) =>
      createWorkspace(trimmed_name, formState.description, signal)
    )

    const created_id = result?.data?.workspace_created?._id

    if (!created_id) {
      return
    }

    setWorkspaceId(created_id)
    setValidationError(null)
    setStep(3)
  }

  function handleInvitesChange(event) {
    setInviteEmails(event.target.value)
    setInviteFeedback(null)
    setInvitesAttempted(false)
    if (validationError) {
      setValidationError(null)
    }
    if (inviteRequest.error && !inviteRequest.loading) {
      inviteRequest.reset()
    }
  }

  async function handleInviteStep(event) {
    event.preventDefault()

    if (!workspaceId) {
      setStep(1)
      return
    }

    if (invitesAttempted) {
      goToWorkspace()
      return
    }

    const emails = parseEmails(inviteEmails)

    if (!emails.length) {
      setInviteFeedback({
        type: 'error',
        message: 'Ingresá al menos un correo electrónico para invitar.'
      })
      return
    }

    const invalid_emails = emails.filter((email) => !EMAIL_REGEX.test(email))

    if (invalid_emails.length) {
      setInviteFeedback({
        type: 'error',
        message: `Revisá ${invalid_emails.length === 1 ? 'este correo' : 'estos correos'}: ${invalid_emails.join(', ')}`
      })
      return
    }

    setInviteFeedback(null)
    setValidationError(null)

    const result = await inviteRequest.sendRequest(async (signal) => {
      const settled = await Promise.allSettled(
        emails.map((email) => inviteMember(workspaceId, { email }, signal))
      )

      const failures = []
      let sent = 0
      let aborted_error = null

      settled.forEach((outcome, index) => {
        if (outcome.status === 'fulfilled') {
          sent += 1
          return
        }
        const error = outcome.reason
        if (error?.name === 'AbortError') {
          aborted_error = error
          return
        }
        failures.push({
          email: emails[index],
          message: error?.message || 'No se pudo enviar la invitación'
        })
      })

      if (aborted_error) {
        throw aborted_error
      }

      return { sent, failures, total: emails.length }
    })

    if (!result) {
      return
    }

    setInvitesAttempted(true)

    if (result.failures.length) {
      setInviteFeedback({
        type: 'error',
        message: `Se enviaron ${result.sent} de ${result.total} invitaciones. Fallaron: ${result.failures
          .map((failure) => `${failure.email} (${failure.message})`)
          .join('; ')}`
      })
      return
    }

    setInviteFeedback({
      type: 'success',
      message: `${result.total === 1 ? 'Invitación enviada' : `${result.total} invitaciones enviadas`}. Entrando al espacio de trabajo…`
    })

    redirectTimeoutRef.current = setTimeout(goToWorkspace, REDIRECT_DELAY_MS)
  }

  const activeStep = STEP_COPY[step]

  return (
    <main className='cw-screen' aria-labelledby='cw-title'>
      <div className='cw-bg' aria-hidden='true' />

      <div className='cw-shell'>
        <section className='cw-card'>
          <div className='cw-panel'>
            <Link className='cw-back' to={return_to}>
              <FaArrowLeft aria-hidden='true' />
              <span>{return_label}</span>
            </Link>

            <ol className='cw-steps' aria-label={`Paso ${step} de 3`}>
              {[1, 2, 3].map((step_number) => (
                <li
                  key={step_number}
                  className={`cw-step${step_number <= step ? ' cw-step--done' : ''}`}
                  aria-current={step_number === step ? 'step' : undefined}
                >
                  <span className='sr-only'>Paso {step_number}</span>
                </li>
              ))}
            </ol>

            <div className='cw-step-body' key={step}>
              <h1 className='cw-title' id='cw-title' ref={headingRef} tabIndex={-1}>
                {activeStep.title}
              </h1>
              <p className='cw-subtitle'>{activeStep.subtitle}</p>

              {step === 1 && (
                <form className='cw-form' onSubmit={handleNameStep} noValidate>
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
                        value={formState.name}
                        onChange={handleChangeInput}
                        placeholder='P. ej.: Ficciones S. A.'
                        autoComplete='organization'
                        maxLength={NAME_MAX_LENGTH}
                        required
                      />
                      <span className='cw-input__counter' aria-hidden='true'>
                        {NAME_MAX_LENGTH - formState.name.length}
                      </span>
                    </div>
                  </div>

                  {validationError && <Alert type='error'>{validationError}</Alert>}

                  <div className='cw-actions'>
                    <button
                      type='submit'
                      className='cw-btn cw-btn--primary'
                      disabled={!formState.name.trim()}
                    >
                      Continuar
                    </button>
                  </div>
                </form>
              )}

              {step === 2 && (
                <form className='cw-form' onSubmit={handleDescriptionStep} noValidate>
                  <div className='cw-field'>
                    <label className='cw-label' htmlFor='workspace-description'>
                      Descripción <span>(opcional)</span>
                    </label>
                    <textarea
                      className='cw-textarea cw-textarea--description'
                      id='workspace-description'
                      name='description'
                      value={formState.description}
                      onChange={handleDescriptionChange}
                      maxLength={DESCRIPTION_MAX_LENGTH}
                      rows={4}
                      placeholder='P. ej.: El espacio del equipo de producto para coordinarnos día a día.'
                    />
                    <span className='cw-counter'>
                      {formState.description.length}/{DESCRIPTION_MAX_LENGTH}
                    </span>
                  </div>

                  {(validationError || (createRequest.error && !createRequest.loading)) && (
                    <Alert type='error'>{validationError || createRequest.error}</Alert>
                  )}

                  <div className='cw-actions'>
                    <button
                      type='submit'
                      className='cw-btn cw-btn--primary'
                      disabled={createRequest.loading}
                      aria-busy={createRequest.loading}
                    >
                      {createRequest.loading ? (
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
              )}

              {step === 3 && (
                <form className='cw-form' onSubmit={handleInviteStep} noValidate>
                  <div className='cw-invite-head'>
                    <label className='cw-label' htmlFor='invite-emails'>
                      Añadir compañero de equipo por correo electrónico
                    </label>
                    <button
                      type='button'
                      className='cw-google'
                      onClick={() => setGoogleNotice(true)}
                    >
                      <FcGoogle aria-hidden='true' />
                      <span>Añadir desde contactos de Google</span>
                    </button>
                  </div>

                  <textarea
                    className='cw-textarea cw-textarea--invites'
                    id='invite-emails'
                    value={inviteEmails}
                    onChange={handleInvitesChange}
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

                  {(validationError || (inviteRequest.error && !inviteRequest.loading)) && (
                    <Alert type='error'>{validationError || inviteRequest.error}</Alert>
                  )}

                  <div className='cw-actions'>
                    <button
                      type='submit'
                      className='cw-btn cw-btn--primary'
                      disabled={!inviteEmails.trim() || inviteRequest.loading}
                      aria-busy={inviteRequest.loading}
                    >
                      {inviteRequest.loading ? (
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
                    onClick={goToWorkspace}
                    disabled={inviteRequest.loading}
                  >
                    Omitir este paso
                  </button>
                </form>
              )}
            </div>
          </div>

          <aside className='cw-preview' aria-hidden='true' ref={previewRef}>
            <div className='cw-preview__scene'>
              <span className='cw-preview__glow' />
              <span className='cw-preview__orb cw-preview__orb--one' />
              <span className='cw-preview__orb cw-preview__orb--two' />
              <span className='cw-preview__sparks'>
                {[0, 1, 2, 3, 4, 5, 6].map((spark) => (
                  <span className='cw-preview__spark' key={spark} />
                ))}
              </span>
            </div>

            <div className='cw-preview__app'>
              <div className='cw-preview__rail'>
                <span className='cw-preview__ws-icon'>{workspaceInitial || 'T'}</span>

                <span className='cw-preview__rail-link cw-preview__rail-link--active'>
                  <FaHouse />
                  <span>Inicio</span>
                </span>
                <span className='cw-preview__rail-link'>
                  <FaFolder />
                  <span>Archivos</span>
                </span>
                <span className='cw-preview__rail-link'>
                  <FaGear />
                  <span>Herramientas</span>
                </span>
                <span className='cw-preview__rail-link'>
                  <FaEllipsis />
                  <span>Más</span>
                </span>

                <span className='cw-preview__rail-spacer' />

                <span className='cw-preview__rail-add'>
                  <FaPlus />
                </span>
                <span className='cw-preview__rail-avatar'>
                  {userInitials || <FaUser />}
                </span>
              </div>

              <div className='cw-preview__sidebar'>
                <p className='cw-preview__name'>{previewName}</p>

                <div className='cw-preview__nav-row'>
                  <FaCommentDots />
                  <span>Sin leer</span>
                </div>
                <div className='cw-preview__nav-row'>
                  <FaAngleRight />
                  <span>Hilos de conversaciones</span>
                </div>

                <div className='cw-preview__section'>
                  <FaAngleDown />
                  <span>Canales</span>
                </div>
                <div className='cw-preview__item'>
                  <FaHashtag />
                  <span>proyecto</span>
                </div>
                <div className='cw-preview__item cw-preview__item--muted'>
                  <FaPlus />
                  <span>Añadir canales</span>
                </div>

                <div className='cw-preview__section'>
                  <FaAngleDown />
                  <span>Mensajes directos</span>
                </div>
                <div className='cw-preview__item cw-preview__item--user'>
                  <span className='cw-preview__small-avatar'>
                    {userInitials || '?'}
                  </span>
                  <span className='cw-preview__user-name'>{previewUserName}</span>
                  <span className='cw-preview__you'>tú</span>
                </div>
                <div className='cw-preview__item cw-preview__item--muted'>
                  <FaUserGroup />
                  <span>Tu compañero de equipo</span>
                </div>
                <div className='cw-preview__item cw-preview__item--muted'>
                  <FaPlus />
                  <span>Añadir compañeros de equipo</span>
                </div>
              </div>

              <div className='cw-preview__chat'>
                <div className='cw-preview__chat-head'>
                  <FaHashtag />
                  <span>proyecto</span>
                </div>
                <div className='cw-preview__chat-tabs'>
                  <span>Mensajes</span>
                </div>
                <div className='cw-preview__chat-body' />
                <div className='cw-preview__composer'>Enviar mensaje a #proyecto</div>
              </div>
            </div>
          </aside>
        </section>
      </div>
    </main>
  )
}

export default CreateWorkspaceScreen
