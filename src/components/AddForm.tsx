import { useRef, useState, type FormEvent } from 'react'
import { MAX_TITLE_LENGTH } from '../model/types'
import './AddForm.css'

export function AddForm({ onAdd }: { onAdd: (title: string) => void }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  function submit(e: FormEvent) {
    e.preventDefault()
    const title = value.trim()
    if (title === '') {
      setError(true)
      inputRef.current?.focus()
      return
    }
    onAdd(title)
    setValue('')
    setError(false)
    inputRef.current?.focus()
  }

  return (
    <form className="add-form" onSubmit={submit} noValidate>
      <label className="add-form__label" htmlFor="new-task">
        New task
      </label>
      <div className="add-form__row">
        <input
          id="new-task"
          ref={inputRef}
          className="add-form__input"
          type="text"
          value={value}
          maxLength={MAX_TITLE_LENGTH}
          placeholder="What needs doing?"
          autoComplete="off"
          aria-invalid={error}
          aria-describedby={error ? 'new-task-error' : undefined}
          onChange={(e) => {
            setValue(e.target.value)
            if (error) setError(false)
          }}
        />
        <button type="submit" className="add-form__button">
          Add
        </button>
      </div>
      <p id="new-task-error" className="add-form__error" role="alert" hidden={!error}>
        {error ? 'Enter a task before adding it.' : ''}
      </p>
    </form>
  )
}
