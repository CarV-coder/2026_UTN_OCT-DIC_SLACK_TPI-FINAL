import React, { useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import useRequest from '../../hooks/useRequest'
import { acceptWorkspaceInvitation } from '../../services/memberService'
import FormButton from '../../Components/Form/FormButton'
import Alert from '../../Components/Alert/Alert'

/*
Pantalla alternativa para aceptar invitaciones cuando el enlace llega al frontend:
/accept-invite?workspace_id=...&invitation_token=...
*/
function AcceptInviteScreen() {
  const [searchParams] = useSearchParams()
  const workspace_id = searchParams.get('workspace_id')
  const invitation_token = searchParams.get('invitation_token')

  const { loading, response, error, sendRequest } = useRequest()
  const navigate = useNavigate()

  function handleAccept(event) {
    event.preventDefault()
    if (!workspace_id || !invitation_token) {
      return
    }
    sendRequest((signal) =>
      acceptWorkspaceInvitation(workspace_id, invitation_token, signal)
    )
  }

  useEffect(() => {
    if (response && workspace_id) {
      const timeout = setTimeout(() => {
        navigate(`/workspace/${workspace_id}`, { replace: true })
      }, 2000)
      return () => clearTimeout(timeout)
    }
  }, [response, workspace_id, navigate])

  const hasParams = Boolean(workspace_id && invitation_token)

  return (
    <div className='form-screen'>
      <div className='form-card'>
        <img
          className='form-logo'
          alt='Slack'
          height='26'
          title='Slack'
          src='https://a.slack-edge.com/bv1-13/slack_logo-97f7334.svg'
        />
        <h1 className='form-title form-title--wrap'>Invitación al espacio de trabajo</h1>
        <p className='form-subtitle'>
          Confirmá que querés unirte a este espacio de trabajo para empezar a colaborar.
        </p>

        {!hasParams ? (
          <div className='form-stack'>
            <Alert type='error'>
              El enlace de invitación es inválido o está incompleto.
            </Alert>
          </div>
        ) : (
          <form className='form-stack' onSubmit={handleAccept}>
            {error && !loading && <Alert type='error'>{error}</Alert>}
            {response && !loading ? (
              <Alert type='success'>
                ¡Invitación aceptada! Te redirigimos al espacio de trabajo...
              </Alert>
            ) : (
              <FormButton loading={loading} loadingText='Aceptando…'>
                Aceptar invitación
              </FormButton>
            )}
          </form>
        )}

        <p className='form-footer'>
          <Link to='/home'>Ir a mis espacios de trabajo</Link> · <Link to='/login'>Iniciar sesión</Link>
        </p>
      </div>
    </div>
  )
}

export default AcceptInviteScreen
