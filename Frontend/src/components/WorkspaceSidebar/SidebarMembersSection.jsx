import React from 'react'
import { NavLink } from 'react-router'
import { FaChevronDown, FaUserGear, FaUserPlus } from 'react-icons/fa6'
import Alert from '../Alert/Alert'
import Avatar from '../Avatar/Avatar'

function SidebarMembersSection({
  accepted_members,
  members_loading,
  members_error,
  reloadMembers,
  canManage,
  currentMember,
  workspace_id,
  collapsed,
  onToggleCollapsed,
  onInvite,
  onManageMember,
  canManageTargetMember,
  onNavigate
}) {
  return (
    <section className='ws-sidebar__section' aria-label='Mensajes directos'>
      <div className='ws-sidebar__section-header'>
        <button
          type='button'
          className='ws-sidebar__section-toggle'
          onClick={onToggleCollapsed}
          aria-expanded={!collapsed}
        >
          <FaChevronDown aria-hidden='true' />
          <span>Mensajes directos</span>
        </button>

        {canManage && (
          <button
            type='button'
            className='ws-sidebar__icon-btn'
            onClick={onInvite}
            title='Invitar miembro'
            aria-label='Invitar miembro'
          >
            <FaUserPlus aria-hidden='true' />
          </button>
        )}
      </div>

      {!collapsed && (
        <>
          {members_loading && (
            <div
              className='ws-sidebar__skeletons'
              role='status'
              aria-live='polite'
              aria-busy='true'
            >
              <span className='sr-only'>Cargando miembros…</span>
              {[0, 1, 2, 3].map((row) => (
                <span
                  className='ws-sidebar__skeleton-row ws-sidebar__skeleton-row--member'
                  key={row}
                  aria-hidden='true'
                >
                  <span className='skeleton skeleton--circle'></span>
                  <span className='skeleton ws-sidebar__skeleton-line'></span>
                </span>
              ))}
            </div>
          )}

          {!members_loading && members_error && (
            <Alert
              type='error'
              compact
              action={
                <button type='button' className='alert__action-btn' onClick={reloadMembers}>
                  Reintentar
                </button>
              }
            >
              {members_error}
            </Alert>
          )}

          {!members_loading && !members_error && accepted_members.length === 0 && (
            <p className='ws-sidebar__status'>Sin miembros</p>
          )}

          {!members_loading && !members_error && accepted_members.length > 0 && (
            <ul className='ws-sidebar__list'>
              {accepted_members.map((member) => {
                const user = member.fk_id_usuario
                const member_name = user?.nombre || user?.email || 'Usuario'
                const is_self = Boolean(
                  currentMember && String(member._id) === String(currentMember._id)
                )
                const manageable = canManageTargetMember(member)

                return (
                  <li key={member._id} className='ws-sidebar__member-row'>
                    <NavLink
                      to={`/workspace/${workspace_id}/dm/${member._id}`}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        `ws-sidebar__item ws-sidebar__item--member${
                          isActive ? ' ws-sidebar__item--active' : ''
                        }`
                      }
                      title={member_name}
                    >
                      <Avatar
                        name={member_name}
                        className='ws-sidebar__member-avatar'
                      >
                        <span className='ws-sidebar__member-presence'></span>
                      </Avatar>
                      <span className='ws-sidebar__item-label'>
                        {member_name}
                        {is_self ? ' (tú)' : ''}
                      </span>
                    </NavLink>

                    {manageable && (
                      <button
                        type='button'
                        className='ws-sidebar__member-manage-btn'
                        onClick={() => onManageMember(member)}
                        title={`Gestionar a ${member_name}`}
                        aria-label={`Gestionar a ${member_name}`}
                      >
                        <FaUserGear aria-hidden='true' />
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          {canManage && (
            <button
              type='button'
              className='ws-sidebar__add-row'
              onClick={onInvite}
            >
              <FaUserPlus aria-hidden='true' />
              <span>Añadir compañeros</span>
            </button>
          )}
        </>
      )}
    </section>
  )
}

export default SidebarMembersSection
