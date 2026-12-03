import React from 'react'
import { useNavigate } from 'react-router'
import WorkspaceList from '../../Components/WorkspaceList/WorkspaceList'
import { getCurrentUserFromToken, removeAuthToken } from '../../utils/authToken'
import './HomeScreen.css'

function HomeScreeen() {
  const navigate = useNavigate()
  const currentUser = getCurrentUserFromToken()

  function handleLogout() {
    removeAuthToken()
    navigate('/login', { replace: true })
  }

  return (
    <div className='home-screen'>
      <header className='home-header'>
        <div className='home-header__brand'>
          <img
            alt='Slack'
            height='24'
            src='https://a.slack-edge.com/bv1-13/slack_logo-97f7334.svg'
          />
        </div>
        <div className='home-header__user'>
          {currentUser && (
            <span className='home-header__user-info'>
              Conectado como <strong>{currentUser.name || currentUser.email}</strong>
            </span>
          )}
          <button
            type='button'
            className='home-header__logout'
            onClick={handleLogout}
          >
            Cerrar sesión
          </button>
        </div>
      </header>

      <main className='home-main'>
        <div className='home-hero'>
          <h1 className='home-title'>¡Bienvenido a Slack!</h1>
          <p className='home-subtitle'>
            Elegí un espacio de trabajo para entrar o creá uno nuevo para tu equipo.
          </p>
        </div>

        <WorkspaceList />
      </main>
    </div>
  )
}

export default HomeScreeen
