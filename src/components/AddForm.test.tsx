import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AddForm } from './AddForm'

describe('AddForm', () => {
  it('adds on Enter, clears and refocuses the input', async () => {
    const onAdd = vi.fn()
    render(<AddForm onAdd={onAdd} />)
    const input = screen.getByLabelText('New task')
    await userEvent.type(input, '  Buy milk  {Enter}')
    expect(onAdd).toHaveBeenCalledExactlyOnceWith('Buy milk')
    expect(input).toHaveValue('')
    expect(input).toHaveFocus()
  })

  it('adds via the Add button and refocuses the input', async () => {
    const onAdd = vi.fn()
    render(<AddForm onAdd={onAdd} />)
    const input = screen.getByLabelText('New task')
    await userEvent.type(input, 'Walk dog')
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(onAdd).toHaveBeenCalledExactlyOnceWith('Walk dog')
    expect(input).toHaveFocus()
  })

  it('rejects whitespace-only input and announces an error', async () => {
    const onAdd = vi.fn()
    render(<AddForm onAdd={onAdd} />)
    const input = screen.getByLabelText('New task')
    await userEvent.type(input, '   {Enter}')
    expect(onAdd).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(/enter a task/i)
    expect(input).toBeInvalid()
    expect(input).toHaveFocus()
  })

  it('clears the error once the user types', async () => {
    render(<AddForm onAdd={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('alert')).toBeVisible()
    await userEvent.type(screen.getByLabelText('New task'), 'a')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('limits the input to 200 characters', () => {
    render(<AddForm onAdd={vi.fn()} />)
    expect(screen.getByLabelText('New task')).toHaveAttribute('maxlength', '200')
  })
})
