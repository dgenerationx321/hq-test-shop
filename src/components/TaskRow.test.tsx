import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Task } from '../model/types'
import TaskRow, { type TaskRowActions } from './TaskRow'

const task: Task = { id: 'a', title: 'Write the report', done: false, createdAt: 1 }

function makeActions(): TaskRowActions {
  return {
    toggle: vi.fn(),
    remove: vi.fn(),
    startEdit: vi.fn(),
    edit: vi.fn(),
    cancelEdit: vi.fn(),
  }
}

function renderRow(overrides: Partial<Parameters<typeof TaskRow>[0]> = {}) {
  const actions = makeActions()
  const drafts = new Map<string, string>()
  render(
    <ul>
      <TaskRow
        task={task}
        index={4}
        setSize={20}
        isEditing={false}
        actions={actions}
        drafts={drafts}
        {...overrides}
      />
    </ul>,
  )
  return { actions, drafts }
}

describe('TaskRow', () => {
  it('has list item semantics with position and set size', () => {
    renderRow()
    const row = screen.getByRole('listitem')
    expect(row).toHaveAttribute('aria-posinset', '5')
    expect(row).toHaveAttribute('aria-setsize', '20')
  })

  it('labels the checkbox with the title and reports toggles', async () => {
    const { actions } = renderRow()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Write the report' }))
    expect(actions.toggle).toHaveBeenCalledWith('a')
  })

  it('reports edit and delete clicks', async () => {
    const { actions } = renderRow()
    await userEvent.click(screen.getByRole('button', { name: 'Edit "Write the report"' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete "Write the report"' }))
    expect(actions.startEdit).toHaveBeenCalledWith('a')
    expect(actions.remove).toHaveBeenCalledWith('a')
  })

  it('styles done tasks distinctly but keeps the text', () => {
    renderRow({ task: { ...task, done: true } })
    expect(screen.getByRole('listitem')).toHaveClass('task-row--done')
    expect(screen.getByText('Write the report')).toBeVisible()
  })

  it('saves the typed text on Enter and cancels on Escape', async () => {
    const { actions } = renderRow({ isEditing: true })
    const input = screen.getByRole('textbox', { name: 'Task title' })
    await userEvent.type(input, '!{Enter}')
    expect(actions.edit).toHaveBeenCalledWith('a', 'Write the report!')
  })

  it('does not save after Escape even though blur follows', async () => {
    const { actions } = renderRow({ isEditing: true })
    await userEvent.type(screen.getByRole('textbox'), 'x{Escape}')
    await userEvent.click(document.body)
    expect(actions.cancelEdit).toHaveBeenCalledTimes(1)
    expect(actions.edit).not.toHaveBeenCalled()
  })

  it('remembers the draft text in the shared drafts map', async () => {
    const { drafts } = renderRow({ isEditing: true })
    await userEvent.type(screen.getByRole('textbox'), '?')
    expect(drafts.get('a')).toBe('Write the report?')
  })
})
