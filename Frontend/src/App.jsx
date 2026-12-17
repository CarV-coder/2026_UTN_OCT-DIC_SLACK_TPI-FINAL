import React from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router'
import ErrorBoundary from './components/ErrorBoundary/ErrorBoundary'
import HomeScreen from './screens/HomeScreen/HomeScreen'
import LandingScreen from './screens/LandingScreen/LandingScreen'
import LoginScreen from './screens/LoginScreen/LoginScreen'
import RegisterScreen from './screens/RegisterScreen/RegisterScreen'
import VerifyEmailScreen from './screens/VerifyEmailScreen/VerifyEmailScreen'
import ResetPasswordScreen from './screens/ResetPasswordScreen/ResetPasswordScreen'
import CreateWorkspaceScreen from './screens/CreateWorkspaceScreen/CreateWorkspaceScreen'
import WorkspaceScreen from './screens/WorkspaceScreen/WorkspaceScreen'
import AcceptInviteScreen from './screens/AcceptInviteScreen/AcceptInviteScreen'
import { WorkspaceProvider } from './contexts/WorkspaceContext'
import { ChannelContextProvider } from './contexts/ChannelContext'
import AuthMiddleware from './middlewares/AuthMiddleware'

/*
WorkspaceScreen con su propio límite de errores, keyeado por workspace_id:
si un workspace falla, los demás siguen funcionando y al cambiar de espacio
el boundary se resetea solo.
*/
function WorkspaceBoundary() {
  const { workspace_id } = useParams()

  return (
    <ErrorBoundary
      key={workspace_id}
      resetKey={workspace_id}
      variant='inline'
      title='No pudimos mostrar este espacio de trabajo'
      message='Algo falló al cargar el espacio. Probá reintentar o volver a tus espacios.'
    >
      <WorkspaceScreen />
    </ErrorBoundary>
  )
}

const App = () => {
  const location = useLocation()

  return (
    <ErrorBoundary resetKey={location.pathname}>
      <Routes>
        <Route path='/' element={<LandingScreen />} />

        <Route element={<AuthMiddleware />}>
          <Route path='/home' element={<HomeScreen />} />
          <Route path='/workspaces/new' element={<CreateWorkspaceScreen />} />

          <Route element={<WorkspaceProvider />}>
            <Route path='/workspace/:workspace_id' element={<WorkspaceBoundary />} />
            <Route path='/workspace/:workspace_id/dm/:member_id' element={<WorkspaceBoundary />} />
            <Route element={<ChannelContextProvider />}>
              <Route path='/workspace/:workspace_id/:channel_id' element={<WorkspaceBoundary />} />
            </Route>
          </Route>
        </Route>

        <Route path='/login' element={<LoginScreen />} />
        <Route path='/register' element={<RegisterScreen />} />
        <Route path='/verify-email' element={<VerifyEmailScreen />} />
        <Route path='/reset-password' element={<ResetPasswordScreen />} />
        <Route path='/accept-invite' element={<AcceptInviteScreen />} />
        <Route path='*' element={<Navigate to='/' replace />} />
      </Routes>
    </ErrorBoundary>
  )
}

export default App
