import React, { useEffect, useRef } from 'react'
import {
  FaAngleDown,
  FaAngleRight,
  FaCommentDots,
  FaEllipsis,
  FaFolder,
  FaGear,
  FaHashtag,
  FaHouse,
  FaPlus,
  FaUser,
  FaUserGroup
} from 'react-icons/fa6'

/*
Vista previa decorativa del workspace.
Incluye el parallax de halos y orbes siguiendo al puntero: solo se activa
con mouse (pointer: fine) y sin movimiento reducido.
*/
function WorkspacePreview({
  previewName,
  previewUserName,
  workspaceInitial,
  userInitials
}) {
  const preview_ref = useRef(null)

  useEffect(() => {
    const preview = preview_ref.current

    if (!preview || typeof window === 'undefined') {
      return undefined
    }

    const finePointer = window.matchMedia('(pointer: fine)')
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    let frame_id = 0
    let target_x = 0
    let target_y = 0
    let current_x = 0
    let current_y = 0

    const can_animate = () => finePointer.matches && !reducedMotion.matches

    const render = () => {
      current_x += (target_x - current_x) * 0.14
      current_y += (target_y - current_y) * 0.14

      preview.style.setProperty('--cw-px', current_x.toFixed(4))
      preview.style.setProperty('--cw-py', current_y.toFixed(4))

      if (Math.abs(target_x - current_x) + Math.abs(target_y - current_y) > 0.002) {
        frame_id = window.requestAnimationFrame(render)
      } else {
        current_x = target_x
        current_y = target_y
        preview.style.setProperty('--cw-px', current_x.toFixed(4))
        preview.style.setProperty('--cw-py', current_y.toFixed(4))
        frame_id = 0
      }
    }

    const start = () => {
      if (!frame_id) {
        frame_id = window.requestAnimationFrame(render)
      }
    }

    const handlePointerMove = (event) => {
      if (!can_animate()) {
        return
      }

      const rect = preview.getBoundingClientRect()

      if (!rect.width || !rect.height) {
        return
      }

      target_x = ((event.clientX - rect.left) / rect.width - 0.5) * 2
      target_y = ((event.clientY - rect.top) / rect.height - 0.5) * 2
      start()
    }

    const handlePointerLeave = () => {
      target_x = 0
      target_y = 0
      start()
    }

    preview.addEventListener('pointermove', handlePointerMove)
    preview.addEventListener('pointerleave', handlePointerLeave)
    preview.addEventListener('pointercancel', handlePointerLeave)

    return () => {
      preview.removeEventListener('pointermove', handlePointerMove)
      preview.removeEventListener('pointerleave', handlePointerLeave)
      preview.removeEventListener('pointercancel', handlePointerLeave)

      if (frame_id) {
        window.cancelAnimationFrame(frame_id)
      }
    }
  }, [])

  return (
    <aside className='cw-preview' aria-hidden='true' ref={preview_ref}>
      <div className='cw-preview__scene'>
        <span className='cw-preview__glow' />
        <span className='cw-preview__orb cw-preview__orb--one' />
        <span className='cw-preview__orb cw-preview__orb--two' />
        <span className='cw-preview__sparks'>
          {[0, 1, 2, 3, 4, 5, 6].map((spark) => (
            <span className='cw-preview__spark' key={spark} />
          ))}
        </span>
      </div>

      <div className='cw-preview__app'>
        <div className='cw-preview__rail'>
          <span className='cw-preview__ws-icon'>{workspaceInitial || 'T'}</span>

          <span className='cw-preview__rail-link cw-preview__rail-link--active'>
            <FaHouse />
            <span>Inicio</span>
          </span>
          <span className='cw-preview__rail-link'>
            <FaFolder />
            <span>Archivos</span>
          </span>
          <span className='cw-preview__rail-link'>
            <FaGear />
            <span>Herramientas</span>
          </span>
          <span className='cw-preview__rail-link'>
            <FaEllipsis />
            <span>Más</span>
          </span>

          <span className='cw-preview__rail-spacer' />

          <span className='cw-preview__rail-add'>
            <FaPlus />
          </span>
          <span className='cw-preview__rail-avatar'>
            {userInitials || <FaUser />}
          </span>
        </div>

        <div className='cw-preview__sidebar'>
          <p className='cw-preview__name'>{previewName}</p>

          <div className='cw-preview__nav-row'>
            <FaCommentDots />
            <span>Sin leer</span>
          </div>
          <div className='cw-preview__nav-row'>
            <FaAngleRight />
            <span>Hilos de conversaciones</span>
          </div>

          <div className='cw-preview__section'>
            <FaAngleDown />
            <span>Canales</span>
          </div>
          <div className='cw-preview__item'>
            <FaHashtag />
            <span>proyecto</span>
          </div>
          <div className='cw-preview__item cw-preview__item--muted'>
            <FaPlus />
            <span>Añadir canales</span>
          </div>

          <div className='cw-preview__section'>
            <FaAngleDown />
            <span>Mensajes directos</span>
          </div>
          <div className='cw-preview__item cw-preview__item--user'>
            <span className='cw-preview__small-avatar'>
              {userInitials || '?'}
            </span>
            <span className='cw-preview__user-name'>{previewUserName}</span>
            <span className='cw-preview__you'>tú</span>
          </div>
          <div className='cw-preview__item cw-preview__item--muted'>
            <FaUserGroup />
            <span>Tu compañero de equipo</span>
          </div>
          <div className='cw-preview__item cw-preview__item--muted'>
            <FaPlus />
            <span>Añadir compañeros de equipo</span>
          </div>
        </div>

        <div className='cw-preview__chat'>
          <div className='cw-preview__chat-head'>
            <FaHashtag />
            <span>proyecto</span>
          </div>
          <div className='cw-preview__chat-tabs'>
            <span>Mensajes</span>
          </div>
          <div className='cw-preview__chat-body' />
          <div className='cw-preview__composer'>Enviar mensaje a #proyecto</div>
        </div>
      </div>
    </aside>
  )
}

export default WorkspacePreview
