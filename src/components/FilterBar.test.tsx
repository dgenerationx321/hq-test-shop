import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FilterBar } from './FilterBar'

describe('FilterBar', () => {
  it('renders a labelled radio group with the current filter checked', () => {
    render(<FilterBar filter="active" onChange={vi.fn()} remaining={2} />)
    const group = screen.getByRole('group', { name: 'Filter tasks' })
    expect(group).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Active' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'All' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'Done' })).not.toBeChecked()
  })

  it('calls onChange with the chosen filter', async () => {
    const onChange = vi.fn()
    render(<FilterBar filter="all" onChange={onChange} remaining={0} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Done' }))
    expect(onChange).toHaveBeenCalledWith('done')
  })

  it('shows the N left counter', () => {
    const { rerender } = render(<FilterBar filter="all" onChange={vi.fn()} remaining={3} />)
    expect(screen.getByText('3 left')).toBeInTheDocument()
    rerender(<FilterBar filter="all" onChange={vi.fn()} remaining={0} />)
    expect(screen.getByText('0 left')).toBeInTheDocument()
  })
})
