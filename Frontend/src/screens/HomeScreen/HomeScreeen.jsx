import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { FaPlus, FaRotateRight } from 'react-icons/fa6'
import Alert from '../../Components/Alert/Alert'
import UserMenu from '../../Components/UserMenu/UserMenu'
import WorkspaceList from '../../Components/WorkspaceList/WorkspaceList'
import {
  DeactivateAccountModal,
  EditProfileModal
} from '../../Components/ProfileModals/ProfileModals'
import useRefreshSpin from '../../hooks/useRefreshSpin'
import useWorkspaceList from '../../hooks/useWorkspaceList'
import { getUserProfile } from '../../services/userService'
import { getCurrentUserFromToken, removeAuthToken } from '../../utils/authToken'
import './HomeScreen.css'

function HomeScreeen() {
  const navigate = useNavigate()
  const [currentUser, setCurrentUser] = useState(() => getCurrentUserFromToken())
  const [profileError, setProfileError] = useState(null)
  const [activeModal, setActiveModal] = useState(null)

  const {
    workspaces_error,
    workspaces_loading,
    workspaces_response,
    reloadWorkspaces
  } = useWorkspaceList()
  const { isSpinning: workspaces_spinning, run: runWorkspacesRefresh } = useRefreshSpin()

  /*
  El JWT conserva el nombre con el que se inició sesión. Para que un cambio
  de nombre se vea incluso después de recargar, el Home consulta el perfil
  actualizado al backend y usa el token solo como respaldo inmediato.
  */
  useEffect(() => {
    const token_user = getCurrentUserFromToken()
    if (!token_user?.id) {
      return undefined
    }

    const controller = new AbortController()

    getUserProfile(token_user.id, controller.signal)
      .then((response) => {
        const profile = response?.data?.user
        if (!profile) {
          return
        }

        setProfileError(null)
        setCurrentUser({
          id: profile._id || token_user.id,
          name: profile.nombre || token_user.name || '',
          email: profile.email || token_user.email || ''
        })
      })
      .catch((error) => {
        if (error?.name === 'AbortError') {
          return
        }
        setProfileError(error?.message || 'No se pudo cargar tu perfil')
      })

    return () => controller.abort()
  }, [])

  function handleLogout() {
    removeAuthToken()
    navigate('/', { replace: true })
  }

  function handleDeactivated() {
    removeAuthToken()
    navigate('/', { replace: true })
  }

  function handleRefreshWorkspaces() {
    runWorkspacesRefresh(reloadWorkspaces)
  }

  function handleProfileUpdated(updated_user) {
    setCurrentUser((previous_user) => ({
      id: updated_user?._id || previous_user?.id || '',
      name: updated_user?.nombre || previous_user?.name || '',
      email: updated_user?.email || previous_user?.email || ''
    }))
    setActiveModal(null)
  }

  return (
    <div className='home-screen'>
      <div className='home-bg' aria-hidden='true'>
        <div className='home-stars home-stars--far' />
        <div className='home-stars home-stars--mid' />
        <div className='home-stars home-stars--near' />
        <span className='home-glow home-glow--top' />
        <span className='home-glow home-glow--right' />
        <span className='home-glow home-glow--left' />
      </div>

      <header className='home-header'>
        <div className='home-header__inner'>
          <UserMenu
            user={currentUser}
            onEditProfile={() => setActiveModal('edit')}
            onLogout={handleLogout}
            onDeactivate={() => setActiveModal('deactivate')}
          />
        </div>
      </header>

      <main className='home-main'>
        <section className='home-hero'>
          <div className='home-copy'>
            <h1 className='home-title'>
              ¡Bienvenido {currentUser?.name} a Slack!
            </h1>
            <p className='home-subtitle'>
              Elegí un espacio para entrar o creá uno nuevo.
            </p>

            {profileError && (
              <div className='home-profile-error'>
                <Alert type='error'>{profileError}</Alert>
              </div>
            )}

            <div className='home-actions'>
              <button
                type='button'
                className='home-button home-button--light'
                onClick={handleRefreshWorkspaces}
                aria-busy={workspaces_spinning}
              >
                <FaRotateRight
                  aria-hidden='true'
                  className={
                    workspaces_spinning
                      ? 'refresh-icon refresh-icon--spinning'
                      : 'refresh-icon'
                  }
                />
                Actualizar espacios
              </button>
              <Link
                className='home-button home-button--brand'
                to='/workspaces/new'
              >
                <FaPlus aria-hidden='true' />
                Crear espacio de trabajo
              </Link>
            </div>
          </div>

          <div className='home-workspaces'>
            <WorkspaceList
              workspaces_error={workspaces_error}
              workspaces_loading={workspaces_loading}
              workspaces_response={workspaces_response}
              onReload={reloadWorkspaces}
            />
          </div>
        </section>
      </main>

      <EditProfileModal
        isOpen={activeModal === 'edit'}
        onClose={() => setActiveModal(null)}
        user={currentUser}
        onUpdated={handleProfileUpdated}
      />

      <DeactivateAccountModal
        isOpen={activeModal === 'deactivate'}
        onClose={() => setActiveModal(null)}
        user={currentUser}
        onDeactivated={handleDeactivated}
      />
    </div>
  )
}

export default HomeScreeen
