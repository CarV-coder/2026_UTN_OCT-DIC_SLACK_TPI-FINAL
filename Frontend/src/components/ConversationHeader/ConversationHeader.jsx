import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  FaArrowsRotate,
  FaBars,
  FaBell,
  FaEllipsis,
  FaHashtag,
  FaMagnifyingGlass,
  FaPen,
  FaThumbtack,
  FaTrash,
  FaUsers
} from 'react-icons/fa6'
import {
  useChannels,
  useMembers,
  useWorkspaceData
} from '../../Contexts/WorkspaceContext'
import useRefreshSpin from '../../hooks/useRefreshSpin'
import './ConversationHeader.css'

/*
Cabecera compartida por canales y mensajes directos.
Incluye el buscador de canales/personas (con navegación por teclado),
el toggle de la lista de miembros y las acciones del canal.
*/

const AVATAR_COLORS = ['#2BAC76', '#1264A3', '#E01E5A', '#ECB22E', '#611F69', '#E8912D', '#0EB07D', '#C239B3']

function getAvatarColor(name = '') {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash + name.charCodeAt(i)) % AVATAR_COLORS.length
  }
  return AVATAR_COLORS[hash]
}

function getMemberName(member) {
  return member?.fk_id_usuario?.nombre || member?.fk_id_usuario?.email || 'Usuario'
}

function ConversationHeader({
  icon,
  title,
  topic,
  onRefresh,
  canManage = false,
  onEdit,
  onDelete,
  onToggleMembers,
  onOpenSidebar,
  membersOpen = false,
  memberCount = 0
}) {
  const navigate = useNavigate()
  const { workspace_id } = useWorkspaceData()
  const { channels = [] } = useChannels()
  const { members = [] } = useMembers()

  const [query, setQuery] = useState('')
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const { isSpinning: isRefreshing, run: runRefresh } = useRefreshSpin()

  const searchRef = useRef(null)
  const inputRef = useRef(null)
  const menuRef = useRef(null)

  const trimmed_query = query.trim()
  const normalized_query = trimmed_query.toLowerCase()

  const search_groups = useMemo(() => {
    if (!normalized_query) {
      return []
    }

    const channel_items = channels
      .filter((channel) => channel.name?.toLowerCase().includes(normalized_query))
      .slice(0, 5)

    const member_items = members
      .filter((member) => member.invitacion_aceptada !== false)
      .filter((member) => getMemberName(member).toLowerCase().includes(normalized_query))
      .slice(0, 5)

    return [
      {
        label: 'Canales',
        items: channel_items.map((channel, index) => ({
          key: `channel-${channel._id}`,
          index,
          type: 'channel',
          id: channel._id,
          name: channel.name,
          to: `/workspace/${workspace_id}/${channel._id}`
        }))
      },
      {
        label: 'Personas',
        items: member_items.map((member, index) => ({
          key: `member-${member._id}`,
          index: channel_items.length + index,
          type: 'member',
          id: member._id,
          name: getMemberName(member),
          to: `/workspace/${workspace_id}/dm/${member._id}`
        }))
      }
    ].filter((group) => group.items.length > 0)
  }, [normalized_query, channels, members, workspace_id])

  const results = useMemo(
    () => search_groups.flatMap((group) => group.items),
    [search_groups]
  )

  useEffect(() => {
    setActiveIndex(0)
  }, [normalized_query])

  useEffect(() => {
    if (!isSearchOpen && !isMenuOpen) {
      return undefined
    }

    function handlePointerDown(event) {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsSearchOpen(false)
        inputRef.current?.blur()
      }
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false)
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsSearchOpen(false)
        setIsMenuOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isSearchOpen, isMenuOpen])

  function focusSearch() {
    setIsSearchOpen(true)
    inputRef.current?.focus()
  }

  function handleRefresh() {
    if (onRefresh) {
      runRefresh(onRefresh)
    }
  }

  function selectResult(result) {
    if (!result) {
      return
    }
    navigate(result.to)
    setQuery('')
    setIsSearchOpen(false)
    setIsMenuOpen(false)
    inputRef.current?.blur()
  }

  function handleSearchKeyDown(event) {
    if (event.key === 'Escape') {
      setIsSearchOpen(false)
      event.currentTarget.blur()
      return
    }

    if (!results.length) {
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((previous) => (previous + 1) % results.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((previous) => (previous - 1 + results.length) % results.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      selectResult(results[activeIndex])
    }
  }

  const show_results = isSearchOpen && normalized_query.length > 0
  const active_result = results[activeIndex]

  return (
    <header className='conv-header'>
      {onOpenSidebar && (
        <button
          type='button'
          className='conv-header__hamburger'
          onClick={onOpenSidebar}
          title='Abrir menú del workspace'
          aria-label='Abrir menú del workspace'
        >
          <FaBars aria-hidden='true' />
        </button>
      )}

      <div className='conv-header__identity'>
        <span className='conv-header__icon' aria-hidden='true'>
          {icon}
        </span>
        <h1 className='conv-header__title' title={title}>
          {title}
        </h1>
        {topic && (
          <>
            <span className='conv-header__divider' aria-hidden='true'></span>
            <p className='conv-header__topic' title={topic}>
              {topic}
            </p>
          </>
        )}
      </div>

      <div className='conv-header__actions'>
        <div
          className={`conv-search${isSearchOpen ? ' conv-search--open' : ''}`}
          ref={searchRef}
        >
          <button
            type='button'
            className='conv-search__trigger'
            aria-label='Buscar canales y personas'
            onClick={focusSearch}
          >
            <FaMagnifyingGlass aria-hidden='true' />
          </button>

          <input
            ref={inputRef}
            type='search'
            className='conv-search__input'
            placeholder='Buscar'
            value={query}
            autoComplete='off'
            aria-label='Buscar canales y personas'
            aria-expanded={show_results}
            aria-controls='conv-search-results'
            aria-activedescendant={
              show_results && active_result
                ? `conv-search-option-${active_result.index}`
                : undefined
            }
            onChange={(event) => {
              setQuery(event.target.value)
              setIsSearchOpen(true)
            }}
            onFocus={() => setIsSearchOpen(true)}
            onKeyDown={handleSearchKeyDown}
          />

          {show_results && (
            <div
              className='conv-search__results'
              id='conv-search-results'
              role='listbox'
              aria-label='Resultados de búsqueda'
            >
              {results.length === 0 && (
                <p className='conv-search__empty'>
                  Sin resultados para “{trimmed_query}”
                </p>
              )}

              {search_groups.map((group) => (
                <div className='conv-search__group' key={group.label}>
                  <span className='conv-search__group-title'>{group.label}</span>
                  {group.items.map((item) => (
                    <button
                      key={item.key}
                      type='button'
                      id={`conv-search-option-${item.index}`}
                      role='option'
                      aria-selected={activeIndex === item.index}
                      className={`conv-search__item${
                        activeIndex === item.index ? ' conv-search__item--active' : ''
                      }`}
                      onMouseEnter={() => setActiveIndex(item.index)}
                      onClick={() => selectResult(item)}
                    >
                      {item.type === 'channel' ? (
                        <span className='conv-search__item-icon' aria-hidden='true'>
                          <FaHashtag />
                        </span>
                      ) : (
                        <span
                          className='conv-search__item-avatar'
                          style={{ backgroundColor: getAvatarColor(item.name) }}
                          aria-hidden='true'
                        >
                          {item.name.charAt(0).toUpperCase()}
                        </span>
                      )}
                      <span className='conv-search__item-name'>{item.name}</span>
                      <span className='conv-search__item-kind'>
                        {item.type === 'channel' ? 'Canal' : 'Persona'}
                      </span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type='button'
          className='conv-header__btn'
          disabled
          title='Notificaciones (próximamente)'
          aria-label='Notificaciones (próximamente)'
        >
          <FaBell aria-hidden='true' />
        </button>
        <button
          type='button'
          className='conv-header__btn'
          disabled
          title='Mensajes fijados (próximamente)'
          aria-label='Mensajes fijados (próximamente)'
        >
          <FaThumbtack aria-hidden='true' />
        </button>

        <button
          type='button'
          className={`conv-header__btn${membersOpen ? ' conv-header__btn--active' : ''}`}
          onClick={onToggleMembers}
          title='Mostrar u ocultar la lista de miembros'
          aria-label='Mostrar u ocultar la lista de miembros'
          aria-pressed={membersOpen}
        >
          <FaUsers aria-hidden='true' />
          <span className='conv-header__count'>{memberCount}</span>
        </button>

        <button
          type='button'
          className='conv-header__btn'
          onClick={handleRefresh}
          title={isRefreshing ? 'Actualizando mensajes…' : 'Actualizar mensajes'}
          aria-label='Actualizar mensajes'
          aria-busy={isRefreshing}
        >
          <FaArrowsRotate
            aria-hidden='true'
            className={
              isRefreshing
                ? 'refresh-icon refresh-icon--spinning'
                : 'refresh-icon'
            }
          />
        </button>

        {canManage && (onEdit || onDelete) && (
          <div className='conv-header__menu' ref={menuRef}>
            <button
              type='button'
              className={`conv-header__btn${isMenuOpen ? ' conv-header__btn--active' : ''}`}
              onClick={() => {
                setIsMenuOpen((previous) => !previous)
                setIsSearchOpen(false)
              }}
              title='Más opciones'
              aria-label='Más opciones'
              aria-haspopup='menu'
              aria-expanded={isMenuOpen}
            >
              <FaEllipsis aria-hidden='true' />
            </button>

            {isMenuOpen && (
              <div className='conv-header__dropdown' role='menu' aria-label='Acciones del canal'>
                {onEdit && (
                  <button
                    type='button'
                    className='conv-header__dropdown-item'
                    role='menuitem'
                    onClick={() => {
                      setIsMenuOpen(false)
                      onEdit()
                    }}
                  >
                    <FaPen aria-hidden='true' />
                    Editar canal
                  </button>
                )}
                {onDelete && (
                  <button
                    type='button'
                    className='conv-header__dropdown-item conv-header__dropdown-item--danger'
                    role='menuitem'
                    onClick={() => {
                      setIsMenuOpen(false)
                      onDelete()
                    }}
                  >
                    <FaTrash aria-hidden='true' />
                    Eliminar canal
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  )
}

export default ConversationHeader
