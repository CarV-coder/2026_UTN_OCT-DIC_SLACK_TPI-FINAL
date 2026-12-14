import React from 'react'
import {
  FaCommentDots,
  FaHashtag,
  FaMagnifyingGlass,
  FaPlus,
  FaUserGroup
} from 'react-icons/fa6'
import './WorkspaceWelcome.css'

/*
Pantalla de inicio de un espacio de trabajo.
Se muestra en /workspace/:workspace_id cuando todavía no hay un canal ni un
mensaje directo seleccionado. Toma como guía la composición de la referencia:
hero de bienvenida con una miniatura animada del workspace, pasos para
empezar y tarjetas con las herramientas principales.
*/

const FEATURES = [
  {
    key: 'channels',
    tone: 'brand',
    icon: <FaHashtag aria-hidden='true' />,
    title: 'Organizá conversaciones en #canales',
    text: 'Creá canales temáticos para cada materia, entrega o equipo de trabajo y mantené cada proyecto ordenado en su propio espacio.'
  },
  {
    key: 'messages',
    tone: 'green',
    icon: <FaCommentDots aria-hidden='true' />,
    title: 'Mensajería instantánea y colaborativa',
    text: 'Enviá mensajes en tiempo real, compartí avances, resolvé dudas rápidamente y mantené a todo el equipo sincronizado.'
  },
  {
    key: 'team',
    tone: 'amber',
    icon: <FaUserGroup aria-hidden='true' />,
    title: 'Gestión de equipos e invitaciones',
    text: 'Invitá nuevos compañeros por correo electrónico a tu espacio de trabajo y consultá la lista de miembros activos en cualquier momento.'
  },
  {
    key: 'search',
    tone: 'pink',
    icon: <FaMagnifyingGlass aria-hidden='true' />,
    title: 'Búsqueda rápida y múltiples espacios',
    text: 'Filtrá canales al instante desde el buscador lateral y alterná fácilmente entre todos tus espacios de trabajo.'
  }
]

function WorkspaceWelcome({
  workspace,
  showCreateChannel = false,
  onCreateChannel
}) {
  const workspace_description = workspace?.description?.trim()

  return (
    <div className='ws-welcome'>
      <div className='ws-welcome__inner'>
        <section className='ws-welcome__hero'>
          <div className='ws-welcome__copy'>
            <span className='ws-welcome__badge'>
              <span className='ws-welcome__badge-dots' aria-hidden='true'>
                <i />
                <i />
                <i />
              </span>
              UTN SLACK <span aria-hidden='true'>•</span> CENTRO DE CANALES
            </span>

            <h1 className='ws-welcome__title'>
              ¡Te damos la bienvenida a tu{' '}
              <span className='ws-welcome__title-accent'>espacio de trabajo</span>!{' '}
              <span className='ws-welcome__wave' aria-hidden='true'>
                👋
              </span>
            </h1>

            <p className='ws-welcome__text'>
              Aquí es donde fluye el trabajo en equipo. Seleccioná un canal en el
              panel lateral para sumarte a la conversación o creá uno nuevo para
              organizar tu próximo proyecto.
            </p>

            {workspace_description && (
              <p className='ws-welcome__description'>{workspace_description}</p>
            )}

            {showCreateChannel && (
              <button
                type='button'
                className='ws-welcome__cta'
                onClick={onCreateChannel}
              >
                <FaPlus aria-hidden='true' />
                <span>Crear un canal</span>
              </button>
            )}
          </div>

          <div className='ws-welcome__preview' aria-hidden='true'>
            <span className='ws-welcome__tag'>#equipo</span>

            <div className='ws-welcome__mock'>
              <span className='ws-welcome__window-dots'>
                <i />
                <i />
                <i />
              </span>

              <div className='ws-welcome__mock-body'>
                <div className='ws-welcome__mock-rail'>
                  <span className='ws-welcome__rail-logo' />
                  <span className='ws-welcome__rail-icon ws-welcome__rail-icon--active' />
                  <span className='ws-welcome__rail-icon' />
                  <span className='ws-welcome__rail-icon' />
                </div>

                <div className='ws-welcome__mock-sidebar'>
                  <span className='ws-welcome__sidebar-title' />
                  <span className='ws-welcome__sidebar-line ws-welcome__sidebar-line--active' />
                  <span className='ws-welcome__sidebar-line' />
                  <span className='ws-welcome__sidebar-line' />
                  <span className='ws-welcome__sidebar-line ws-welcome__sidebar-line--short' />
                </div>

                <div className='ws-welcome__mock-chat'>
                  <span className='ws-welcome__chat-head' />

                  <div className='ws-welcome__mock-message'>
                    <span className='ws-welcome__mock-avatar ws-welcome__mock-avatar--blue' />
                    <span className='ws-welcome__mock-lines'>
                      <span className='ws-welcome__mock-line ws-welcome__mock-line--name' />
                      <span className='ws-welcome__mock-line ws-welcome__mock-line--wide' />
                    </span>
                  </div>

                  <div className='ws-welcome__mock-message'>
                    <span className='ws-welcome__mock-avatar ws-welcome__mock-avatar--green' />
                    <span className='ws-welcome__mock-lines'>
                      <span className='ws-welcome__mock-line ws-welcome__mock-line--name' />
                      <span className='ws-welcome__mock-line ws-welcome__mock-line--wide' />
                    </span>
                  </div>

                  <span className='ws-welcome__mock-typing'>
                    <i />
                    <i />
                    <i />
                  </span>

                  <span className='ws-welcome__mock-input' />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className='ws-welcome__steps' aria-labelledby='ws-welcome-steps-title'>
          <h2 className='ws-welcome__steps-title' id='ws-welcome-steps-title'>
            ¿Cómo empezar ahora?
          </h2>

          <ol className='ws-welcome__steps-list'>
            <li>
              <span className='ws-welcome__step-number' aria-hidden='true'>
                1
              </span>
              Elegí un canal de la lista izquierda
            </li>
            <li>
              <span className='ws-welcome__step-number' aria-hidden='true'>
                2
              </span>
              O tocá “+ Crear canal” para uno nuevo
            </li>
            <li>
              <span className='ws-welcome__step-number' aria-hidden='true'>
                3
              </span>
              ¡Enviá tu primer mensaje al equipo!
            </li>
          </ol>
        </section>

        <section className='ws-welcome__features'>
          <div className='ws-welcome__features-head'>
            <h2>Todo lo que podés hacer en la aplicación</h2>
            <span>Explorá las herramientas de tu espacio</span>
          </div>

          <div className='ws-welcome__features-grid'>
            {FEATURES.map((feature) => (
              <article
                key={feature.key}
                className={`ws-welcome__feature ws-welcome__feature--${feature.tone}`}
              >
                <span className='ws-welcome__feature-icon'>{feature.icon}</span>
                <div className='ws-welcome__feature-body'>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

export default WorkspaceWelcome
