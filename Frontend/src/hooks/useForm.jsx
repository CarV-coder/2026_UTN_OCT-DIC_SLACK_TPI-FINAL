import { useCallback, useState } from "react"

function useForm(initial_state) {
    const [formState, setFormState] = useState(initial_state)

    const handleChangeInput = useCallback((event) => {
        const input = event.target
        const field_name = input.name
        const field_value = input.type === 'checkbox' ? input.checked : input.value

        setFormState((prevState) => ({
            ...prevState,
            [field_name]: field_value
        }))
    }, [])

    const resetForm = useCallback((nextState = initial_state) => {
        setFormState(nextState)
    }, [initial_state])

    return {
        formState,
        handleChangeInput,
        setFormState,
        resetForm
    }
}

export default useForm
