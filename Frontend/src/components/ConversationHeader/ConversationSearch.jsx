import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { FaHashtag, FaMagnifyingGlass } from 'react-icons/fa6'
import {
  useChannels,
  useMembers,
  useWorkspaceData
} from '../../contexts/WorkspaceContext'
import Avatar from '../Avatar/Avatar'

/*
Buscador de canales y personas con navegación por teclado.
El padre controla si está abierto (isOpen) para poder cerrarlo al abrir el
menú de opciones; la query y el índice activo viven acá.
*/

function getMemberName(member) {
  return member?.fk_id_usuario?.nombre || member?.fk_id_usuario?.email || 'Usuario'
}

function ConversationSearch({ isOpen, onOpen, onClose, onSelectResult }) {
  const navigate = useNavigate()
  const { workspace_id } = useWorkspaceData()
  const { channels = [] } = useChannels()
  const { members = [] } = useMembers()

  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  const searchRef = useRef(null)
  const inputRef = useRef(null)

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
    if (!isOpen) {
      return undefined
    }

    function handlePointerDown(event) {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        onClose?.()
        inputRef.current?.blur()
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose?.()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  function focusSearch() {
    onOpen?.()
    inputRef.current?.focus()
  }

  function selectResult(result) {
    if (!result) {
      return
    }
    navigate(result.to)
    setQuery('')
    onClose?.()
    onSelectResult?.()
    inputRef.current?.blur()
  }

  function handleSearchKeyDown(event) {
    if (event.key === 'Escape') {
      onClose?.()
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

  const show_results = isOpen && normalized_query.length > 0
  const active_result = results[activeIndex]

  return (
    <div
      className={`conv-search${isOpen ? ' conv-search--open' : ''}`}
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
          onOpen?.()
        }}
        onFocus={() => onOpen?.()}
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
                    <Avatar
                      name={item.name}
                      className='conv-search__item-avatar'
                    />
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
  )
}

export default ConversationSearch
