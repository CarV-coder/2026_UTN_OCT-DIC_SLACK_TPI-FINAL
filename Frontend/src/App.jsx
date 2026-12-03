import React from 'react'
import { Navigate, Route, Routes } from 'react-router'
import HomeScreeen from './screens/HomeScreen/HomeScreeen'
import LoginScreen from './screens/LoginScreen/LoginScreen'
import RegisterScreen from './screens/RegisterScreen/RegisterScreen'
import VerifyEmailScreen from './screens/VerifyEmailScreen/VerifyEmailScreen'
import ResendEmailVerificationScreen from './screens/ResendEmailVerificationScreen/ResendEmailVerificationScreen'
import ForgotPasswordScreen from './screens/ForgotPasswordScreen/ForgotPasswordScreen'
import ResetPasswordScreen from './screens/ResetPasswordScreen/ResetPasswordScreen'
import CreateWorkspaceScreen from './screens/CreateWorkspaceScreen/CreateWorkspaceScreen'
import WorkspaceScreen from './screens/WorkspaceScreen/WorkspaceScreen'
import AcceptInviteScreen from './screens/AcceptInviteScreen/AcceptInviteScreen'
import { WorkspaceProvider } from './Contexts/WorkspaceContext'
import { ChannelContextProvider } from './Contexts/ChannelContext'
import AuthMiddleware from './Middlewares/AuthMiddleware'

const App = () => {
  return (
    <Routes>
      <Route element={<AuthMiddleware />}>
        <Route path='/' element={<HomeScreeen />} />
        <Route path='/home' element={<HomeScreeen />} />
        <Route path='/workspaces/new' element={<CreateWorkspaceScreen />} />

        <Route element={<WorkspaceProvider />}>
          <Route path='/workspace/:workspace_id' element={<WorkspaceScreen />} />
          <Route path='/workspace/:workspace_id/dm/:member_id' element={<WorkspaceScreen />} />
          <Route element={<ChannelContextProvider />}>
            <Route path='/workspace/:workspace_id/:channel_id' element={<WorkspaceScreen />} />
          </Route>
        </Route>
      </Route>

      <Route path='/login' element={<LoginScreen />} />
      <Route path='/register' element={<RegisterScreen />} />
      <Route path='/verify-email' element={<VerifyEmailScreen />} />
      <Route path='/resend-email-verification' element={<ResendEmailVerificationScreen />} />
      <Route path='/forgot-password' element={<ForgotPasswordScreen />} />
      <Route path='/reset-password' element={<ResetPasswordScreen />} />
      <Route path='/accept-invite' element={<AcceptInviteScreen />} />
      <Route path='*' element={<Navigate to='/' replace />} />
    </Routes>
  )
}

export default App
