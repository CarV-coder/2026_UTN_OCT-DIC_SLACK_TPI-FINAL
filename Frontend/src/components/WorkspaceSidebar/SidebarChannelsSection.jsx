import React from 'react'
import { NavLink } from 'react-router'
import { FaChevronDown, FaHashtag, FaPlus } from 'react-icons/fa6'
import Alert from '../Alert/Alert'

function SidebarChannelsSection({
  channels,
  channels_loading,
  channels_error,
  reloadChannels,
  canManage,
  workspace_id,
  collapsed,
  onToggleCollapsed,
  onCreateChannel,
  onNavigate
}) {
  return (
    <section className='ws-sidebar__section' aria-label='Canales'>
      <div className='ws-sidebar__section-header'>
        <button
          type='button'
          className='ws-sidebar__section-toggle'
          onClick={onToggleCollapsed}
          aria-expanded={!collapsed}
        >
          <FaChevronDown aria-hidden='true' />
          <span>Canales</span>
        </button>

        {canManage && (
          <button
            type='button'
            className='ws-sidebar__icon-btn'
            onClick={onCreateChannel}
            title='Crear canal'
            aria-label='Crear canal'
          >
            <FaPlus aria-hidden='true' />
          </button>
        )}
      </div>

      {!collapsed && (
        <>
          {channels_loading && (
            <div
              className='ws-sidebar__skeletons'
              role='status'
              aria-live='polite'
              aria-busy='true'
            >
              <span className='sr-only'>Cargando canales…</span>
              {[0, 1, 2, 3, 4, 5].map((row) => (
                <span className='ws-sidebar__skeleton-row' key={row} aria-hidden='true'>
                  <span className='skeleton ws-sidebar__skeleton-line'></span>
                </span>
              ))}
            </div>
          )}

          {!channels_loading && channels_error && (
            <Alert
              type='error'
              compact
              action={
                <button type='button' className='alert__action-btn' onClick={reloadChannels}>
                  Reintentar
                </button>
              }
            >
              {channels_error}
            </Alert>
          )}

          {!channels_loading && !channels_error && channels.length === 0 && (
            <p className='ws-sidebar__status'>No hay canales aún</p>
          )}

          {!channels_loading && !channels_error && channels.length > 0 && (
            <ul className='ws-sidebar__list'>
              {channels.map((channel) => (
                <li key={channel._id}>
                  <NavLink
                    to={`/workspace/${workspace_id}/${channel._id}`}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `ws-sidebar__item${isActive ? ' ws-sidebar__item--active' : ''}`
                    }
                    title={channel.name}
                  >
                    <FaHashtag className='ws-sidebar__hash' aria-hidden='true' />
                    <span className='ws-sidebar__item-label'>{channel.name}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          )}

          {canManage && (
            <button
              type='button'
              className='ws-sidebar__add-row'
              onClick={onCreateChannel}
            >
              <FaPlus aria-hidden='true' />
              <span>Añadir canales</span>
            </button>
          )}
        </>
      )}
    </section>
  )
}

export default SidebarChannelsSection
