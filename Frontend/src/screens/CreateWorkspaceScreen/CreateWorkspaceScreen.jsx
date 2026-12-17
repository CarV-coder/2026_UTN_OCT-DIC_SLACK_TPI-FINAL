import React, { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { FaArrowLeft } from 'react-icons/fa6'
import useForm from '../../hooks/useForm'
import useRequest from '../../hooks/useRequest'
import { createWorkspace } from '../../services/workspaceService'
import { inviteMember } from '../../services/memberService'
import { getCurrentUserFromToken } from '../../utils/authToken'
import { getInitials } from '../../utils/avatar'
import DescriptionStep from './DescriptionStep'
import InviteStep from './InviteStep'
import NameStep from './NameStep'
import WorkspacePreview from './WorkspacePreview'
import {
  EMAIL_REGEX,
  NAME_MAX_LENGTH,
  REDIRECT_DELAY_MS
} from './constants'
import { parseEmails } from './parseEmails'
import './CreateWorkspaceScreen.css'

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
  const navigate = useNavigate()

  const previewName = formState.name.trim() || 'Tu espacio de trabajo'
  const previewUserName = currentUser?.name?.trim() || 'Tu nombre'
  const workspaceInitial = previewName.charAt(0).toUpperCase()
  const userInitials = currentUser?.name ? getInitials(currentUser.name) : ''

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
                <NameStep
                  name={formState.name}
                  onChange={handleChangeInput}
                  validationError={validationError}
                  onSubmit={handleNameStep}
                />
              )}

              {step === 2 && (
                <DescriptionStep
                  description={formState.description}
                  onChange={handleDescriptionChange}
                  validationError={validationError}
                  error={createRequest.error}
                  loading={createRequest.loading}
                  onSubmit={handleDescriptionStep}
                />
              )}

              {step === 3 && (
                <InviteStep
                  inviteEmails={inviteEmails}
                  onChange={handleInvitesChange}
                  googleNotice={googleNotice}
                  onShowGoogleNotice={() => setGoogleNotice(true)}
                  inviteFeedback={inviteFeedback}
                  validationError={validationError}
                  error={inviteRequest.error}
                  loading={inviteRequest.loading}
                  invitesAttempted={invitesAttempted}
                  onSubmit={handleInviteStep}
                  onSkip={goToWorkspace}
                />
              )}
            </div>
          </div>

          <WorkspacePreview
            previewName={previewName}
            previewUserName={previewUserName}
            workspaceInitial={workspaceInitial}
            userInitials={userInitials}
          />
        </section>
      </div>
    </main>
  )
}

export default CreateWorkspaceScreen
