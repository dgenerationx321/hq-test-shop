import { useLayoutEffect } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { TasksProvider, useTasksDispatch, useTasksState } from '../model/store'
import type { Task } from '../model/types'
import TaskList from './TaskList'

const VIEWPORT = 400
const ROW = 48
const CHARS_PER_LINE = 40
const LINE = 24

/** jsdom has no layout: fake a 400px viewport and rows whose height grows with their title. */
function rowHeight(el: Element): number {
  const title = el.querySelector('.task-row__title')?.textContent ?? ''
  const lines = Math.max(1, Math.ceil(title.length / CHARS_PER_LINE))
  return ROW + (lines - 1) * LINE
}

const protoRect = Element.prototype.getBoundingClientRect
const offsetHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight')
const offsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth')

beforeAll(() => {
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const isRow = this.tagName === 'LI'
    const height = isRow ? rowHeight(this) : VIEWPORT
    return { width: 600, height, top: 0, left: 0, right: 600, bottom: height, x: 0, y: 0, toJSON() {} }
  }
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get(this: HTMLElement) {
      return this.tagName === 'LI' ? rowHeight(this) : VIEWPORT
    },
  })
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    get: () => 600,
  })
  // The virtualizer reads the scroll viewport size from clientWidth/clientHeight.
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
    configurable: true,
    get: () => VIEWPORT,
  })
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => 600,
  })
})

afterAll(() => {
  delete (HTMLElement.prototype as unknown as Record<string, unknown>).clientHeight
  delete (HTMLElement.prototype as unknown as Record<string, unknown>).clientWidth
  Element.prototype.getBoundingClientRect = protoRect
  if (offsetHeight) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', offsetHeight)
  if (offsetWidth) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', offsetWidth)
})

function makeTasks(count: number, title = (i: number) => `Task ${i}`): Task[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `id-${i}`,
    title: title(i),
    done: false,
    createdAt: i,
  }))
}

function Harness({ initial }: { initial: Task[] }) {
  const dispatch = useTasksDispatch()
  const { tasks } = useTasksState()
  useLayoutEffect(() => {
    dispatch({ type: 'hydrate', tasks: initial })
  }, [dispatch, initial])
  return <TaskList tasks={tasks} />
}

function setup(tasks: Task[]) {
  return render(
    <TasksProvider persist={false}>
      <Harness initial={tasks} />
    </TasksProvider>,
  )
}

const scroller = () => screen.getByTestId('task-list-scroller')

function scrollTo(top: number) {
  act(() => {
    scroller().scrollTop = top
    fireEvent.scroll(scroller())
  })
}

describe('TaskList', () => {
  it('shows an empty state when there are no tasks', () => {
    setup([])
    expect(screen.getByText('Nothing to do yet')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('renders far fewer rows than the 10,000 tasks', () => {
    setup(makeTasks(10_000))
    const rows = screen.getAllByRole('listitem')
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.length).toBeLessThan(60)
    expect(screen.queryByText('Task 5000')).not.toBeInTheDocument()
  })

  it('exposes aria-setsize and aria-posinset', () => {
    setup(makeTasks(10_000))
    const first = screen.getAllByRole('listitem')[0]
    expect(first).toHaveAttribute('aria-setsize', '10000')
    expect(first).toHaveAttribute('aria-posinset', '1')
    scrollTo(ROW * 5000)
    const mid = screen.getAllByRole('listitem')
    expect(mid[0]).toHaveAttribute('aria-setsize', '10000')
    const positions = mid.map((row) => Number(row.getAttribute('aria-posinset')))
    expect(Math.min(...positions)).toBeGreaterThan(4000)
    expect(Math.max(...positions)).toBeLessThan(5500)
    expect(new Set(positions).size).toBe(positions.length)
  })

  it('does not overlap rows when titles wrap', () => {
    const long = 'word '.repeat(60).trim()
    setup(makeTasks(30, (i) => (i % 3 === 0 ? long : `Short ${i}`)))
    const rows = screen.getAllByRole('listitem')
    expect(rows.length).toBeGreaterThan(3)
    let previousEnd = 0
    for (const row of rows) {
      const start = Number(/translateY\(([\d.]+)px\)/.exec(row.style.transform)?.[1])
      expect(start).toBeGreaterThanOrEqual(previousEnd)
      previousEnd = start + rowHeight(row)
    }
    // A long title is taller than a short one, so it was measured rather than assumed.
    expect(rowHeight(rows[0])).toBeGreaterThan(rowHeight(rows[1]))
  })

  it('renders titles as text, never as HTML', () => {
    setup(makeTasks(1, () => '<img src=x onerror=alert(1)> <b>bold</b>'))
    expect(screen.getByText('<img src=x onerror=alert(1)> <b>bold</b>')).toBeInTheDocument()
    expect(document.querySelector('.task-row img, .task-row b')).toBeNull()
  })

  it('toggles done with the checkbox', async () => {
    setup(makeTasks(3))
    const box = screen.getByRole('checkbox', { name: 'Task 1' })
    await userEvent.click(box)
    expect(box).toBeChecked()
    expect(box.closest('li')).toHaveClass('task-row--done')
  })

  it('deletes a task', async () => {
    setup(makeTasks(3))
    await userEvent.click(screen.getByRole('button', { name: 'Delete "Task 1"' }))
    expect(screen.queryByText('Task 1')).not.toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  describe('inline edit', () => {
    async function startEdit(title: string) {
      await userEvent.click(screen.getByRole('button', { name: `Edit "${title}"` }))
      return screen.getByRole('textbox', { name: 'Task title' })
    }

    it('saves on Enter and returns focus to the edit button', async () => {
      setup(makeTasks(3))
      const input = await startEdit('Task 1')
      expect(input).toHaveFocus()
      await userEvent.clear(input)
      await userEvent.type(input, 'Renamed{Enter}')
      expect(screen.getByText('Renamed')).toBeInTheDocument()
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Edit "Renamed"' })).toHaveFocus()
    })

    it('saves on blur', async () => {
      setup(makeTasks(3))
      const input = await startEdit('Task 1')
      await userEvent.clear(input)
      await userEvent.type(input, 'Via blur')
      await userEvent.click(document.body)
      expect(screen.getByText('Via blur')).toBeInTheDocument()
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    })

    it('cancels on Escape and keeps the old title', async () => {
      setup(makeTasks(3))
      const input = await startEdit('Task 1')
      await userEvent.clear(input)
      await userEvent.type(input, 'Discarded{Escape}')
      expect(screen.getByText('Task 1')).toBeInTheDocument()
      expect(screen.queryByText('Discarded')).not.toBeInTheDocument()
    })

    it('keeps the old title when the edit is empty', async () => {
      setup(makeTasks(3))
      const input = await startEdit('Task 1')
      await userEvent.clear(input)
      await userEvent.type(input, '   {Enter}')
      expect(screen.getByText('Task 1')).toBeInTheDocument()
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    })

    it('survives scrolling the row out and back, with draft text and focus', async () => {
      setup(makeTasks(10_000))
      const input = await startEdit('Task 2')
      await userEvent.type(input, ' draft')

      scrollTo(ROW * 5000)
      expect(screen.getByRole('textbox', { name: 'Task title' })).toBeInTheDocument()
      expect(screen.getAllByRole('listitem').length).toBeLessThan(60)

      scrollTo(0)
      const back = screen.getByRole('textbox', { name: 'Task title' })
      expect(back).toHaveValue('Task 2 draft')
      expect(within(back.closest('li') as HTMLElement).getByRole('checkbox')).toBeInTheDocument()
      expect(back).toHaveFocus()

      await userEvent.type(back, '{Enter}')
      expect(screen.getByText('Task 2 draft')).toBeInTheDocument()
    })
  })
})
