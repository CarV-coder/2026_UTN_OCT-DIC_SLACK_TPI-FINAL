import React, { useEffect, useState } from 'react'
import { useWorkspaceActions } from '../../contexts/WorkspaceContext'
import useRequest from '../../hooks/useRequest'
import Alert from '../Alert/Alert'
import FormButton from '../Form/FormButton'
import TextArea from '../Form/TextArea'
import TextField from '../Form/TextField'
import Modal from '../Modal/Modal'

const CHANNEL_NAME_MAX = 30
const CHANNEL_DESC_MAX = 500

function ChannelFormModal({
  isOpen,
  onClose,
  initialChannel = null,
  onSuccess
}) {
  const isEditMode = Boolean(initialChannel)
  const { createWorkspaceChannel, updateWorkspaceChannel } = useWorkspaceActions()
  const { loading, error, sendRequest, reset } = useRequest()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [validationError, setValidationError] = useState(null)

  useEffect(() => {
    if (isOpen) {
      setName(initialChannel?.name || '')
      setDescription(initialChannel?.description || '')
      setValidationError(null)
      reset()
    }
  }, [isOpen, initialChannel, reset])

  function handleClose() {
    if (!loading) {
      onClose?.()
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!name.trim()) {
      setValidationError('El nombre del canal es requerido')
      return
    }

    setValidationError(null)
    const channel = await sendRequest((signal) =>
      isEditMode
        ? updateWorkspaceChannel(initialChannel._id, { name, description }, signal)
        : createWorkspaceChannel({ name, description }, signal)
    )

    if (channel) {
      onSuccess?.(channel)
      onClose()
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={isEditMode ? 'Editar canal' : 'Crear nuevo canal'}
    >
      <form className='form-stack' onSubmit={handleSubmit}>
        <TextField
          name='channel-name'
          label='Nombre del canal:'
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            if (validationError) setValidationError(null)
            if (error && !loading) reset()
          }}
          maxLength={CHANNEL_NAME_MAX}
          placeholder='ej: general'
          required
        />
        <TextArea
          name='channel-description'
          label='Descripción (opcional):'
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={CHANNEL_DESC_MAX}
          rows={3}
        />
        {(validationError || (error && !loading)) && (
          <Alert type='error'>{validationError || error}</Alert>
        )}
        <FormButton loading={loading} loadingText='Guardando…'>
          {isEditMode ? 'Guardar cambios' : 'Crear canal'}
        </FormButton>
      </form>
    </Modal>
  )
}

export default ChannelFormModal
