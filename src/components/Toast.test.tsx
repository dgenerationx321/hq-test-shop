import { useLayoutEffect } from 'react'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeSeedTasks } from '../dev/seed'
import { TasksProvider, useTaskActions, useTasksDispatch, useTasksState } from '../model/store'
import { Toast } from './Toast'

function Probe() {
  const dispatch = useTasksDispatch()
  const { tasks } = useTasksState()
  const { remove } = useTaskActions()
  useLayoutEffect(() => {
    dispatch({
      type: 'hydrate',
      tasks: ['a', 'b', 'c'].map((id, i) => ({ id, title: id, done: false, createdAt: i })),
    })
  }, [dispatch])
  return (
    <>
      <p data-testid="order">{tasks.map((t) => t.id).join('')}</p>
      <button onClick={() => remove('b')}>remove b</button>
    </>
  )
}

function setup() {
  render(
    <TasksProvider persist={false}>
      <Probe />
      <Toast />
    </TasksProvider>,
  )
}

describe('Toast', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => vi.useRealTimers())

  const remove = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(screen.getByText('remove b'))

  it('is an empty live region until something is deleted', () => {
    setup()
    const region = screen.getByRole('status')
    expect(region).toBeEmptyDOMElement()
  })

  it('announces a delete with an Undo button', async () => {
    setup()
    await remove()
    expect(screen.getByRole('status')).toHaveTextContent('Task deleted')
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument()
    expect(screen.getByTestId('order')).toHaveTextContent('ac')
  })

  it('does not take focus', async () => {
    setup()
    await remove()
    expect(screen.getByRole('button', { name: 'Undo' })).not.toHaveFocus()
  })

  it('Undo restores the task in its original place and hides the toast', async () => {
    setup()
    await remove()
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(
      screen.getByRole('button', { name: 'Undo' }),
    )
    expect(screen.getByTestId('order')).toHaveTextContent('abc')
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument()
  })

  it('disappears after about five seconds', async () => {
    setup()
    await remove()
    act(() => {
      vi.advanceTimersByTime(4900)
    })
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument()
    expect(screen.getByTestId('order')).toHaveTextContent('ac')
  })

  it('pauses while hovered and restarts after', async () => {
    setup()
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    await user.click(screen.getByText('remove b'))
    await user.hover(screen.getByRole('button', { name: 'Undo' }))
    act(() => {
      vi.advanceTimersByTime(20_000)
    })
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument()
    await user.unhover(screen.getByRole('button', { name: 'Undo' }))
    act(() => {
      vi.advanceTimersByTime(5100)
    })
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument()
  })
})

describe('makeSeedTasks', () => {
  it('builds 10,000 unique tasks with short and long titles', () => {
    const tasks = makeSeedTasks()
    expect(tasks).toHaveLength(10_000)
    expect(new Set(tasks.map((t) => t.id)).size).toBe(10_000)
    const lengths = tasks.map((t) => t.title.length)
    expect(Math.min(...lengths)).toBeLessThan(30)
    expect(Math.max(...lengths)).toBeGreaterThan(120)
    expect(Math.max(...lengths)).toBeLessThanOrEqual(200)
    expect(tasks.some((t) => t.done)).toBe(true)
  })
})
