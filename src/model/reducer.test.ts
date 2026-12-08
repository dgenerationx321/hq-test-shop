import { describe, expect, it } from 'vitest'
import { initialState, normalizeTitle, tasksReducer } from './reducer'
import type { Task, TasksState } from './types'

const task = (id: string, over: Partial<Task> = {}): Task => ({
  id,
  title: `Task ${id}`,
  done: false,
  createdAt: 1,
  ...over,
})

const stateWith = (tasks: Task[], over: Partial<TasksState> = {}): TasksState => ({
  ...initialState,
  tasks,
  ...over,
})

describe('normalizeTitle', () => {
  it('trims', () => expect(normalizeTitle('  hi  ')).toBe('hi'))
  it('rejects empty and whitespace', () => {
    expect(normalizeTitle('')).toBeNull()
    expect(normalizeTitle(' \t\n ')).toBeNull()
  })
  it('caps at 200 characters', () => {
    expect(normalizeTitle('x'.repeat(300))).toHaveLength(200)
  })
})

describe('add', () => {
  it('adds a trimmed task at the top', () => {
    const s = tasksReducer(stateWith([task('a')]), {
      type: 'add',
      id: 'b',
      title: '  new  ',
      createdAt: 5,
    })
    expect(s.tasks).toEqual([{ id: 'b', title: 'new', done: false, createdAt: 5 }, task('a')])
  })

  it('rejects empty and whitespace titles, returning the same state', () => {
    const before = stateWith([task('a')])
    expect(tasksReducer(before, { type: 'add', id: 'b', title: '', createdAt: 1 })).toBe(before)
    expect(tasksReducer(before, { type: 'add', id: 'b', title: '   ', createdAt: 1 })).toBe(before)
  })

  it('caps long titles at 200 characters', () => {
    const s = tasksReducer(initialState, {
      type: 'add',
      id: 'a',
      title: 'y'.repeat(500),
      createdAt: 1,
    })
    expect(s.tasks[0].title).toHaveLength(200)
  })

  it('ignores a duplicate id', () => {
    const before = stateWith([task('a')])
    expect(tasksReducer(before, { type: 'add', id: 'a', title: 'x', createdAt: 1 })).toBe(before)
  })

  it('does not mutate the previous state', () => {
    const before = stateWith([task('a')])
    const snapshot = structuredClone(before)
    tasksReducer(before, { type: 'add', id: 'b', title: 'x', createdAt: 1 })
    expect(before).toEqual(snapshot)
  })
})

describe('edit', () => {
  it('updates the title (trimmed) and leaves edit mode', () => {
    const s = tasksReducer(stateWith([task('a')], { editingId: 'a' }), {
      type: 'edit',
      id: 'a',
      title: '  renamed ',
    })
    expect(s.tasks[0].title).toBe('renamed')
    expect(s.editingId).toBeNull()
  })

  it('rejects empty and whitespace edits and keeps the old title', () => {
    for (const title of ['', '   ']) {
      const s = tasksReducer(stateWith([task('a')], { editingId: 'a' }), {
        type: 'edit',
        id: 'a',
        title,
      })
      expect(s.tasks[0].title).toBe('Task a')
      expect(s.editingId).toBeNull()
    }
  })

  it('caps long titles at 200 characters', () => {
    const s = tasksReducer(stateWith([task('a')]), { type: 'edit', id: 'a', title: 'z'.repeat(250) })
    expect(s.tasks[0].title).toHaveLength(200)
  })

  it('only changes the targeted task', () => {
    const before = stateWith([task('a'), task('b')])
    const s = tasksReducer(before, { type: 'edit', id: 'a', title: 'new' })
    expect(s.tasks[1]).toBe(before.tasks[1])
  })

  it('ignores an unknown id', () => {
    const before = stateWith([task('a')])
    expect(tasksReducer(before, { type: 'edit', id: 'nope', title: 'x' })).toBe(before)
  })
})

describe('toggle', () => {
  it('toggles done both ways', () => {
    const once = tasksReducer(stateWith([task('a')]), { type: 'toggle', id: 'a' })
    expect(once.tasks[0].done).toBe(true)
    const twice = tasksReducer(once, { type: 'toggle', id: 'a' })
    expect(twice.tasks[0].done).toBe(false)
  })

  it('ignores an unknown id', () => {
    const before = stateWith([task('a')])
    expect(tasksReducer(before, { type: 'toggle', id: 'nope' })).toBe(before)
  })
})

describe('delete and restore', () => {
  const three = () => stateWith([task('a'), task('b'), task('c')])

  it('removes the task and remembers it with its index', () => {
    const s = tasksReducer(three(), { type: 'delete', id: 'b' })
    expect(s.tasks.map((t) => t.id)).toEqual(['a', 'c'])
    expect(s.lastDeleted).toEqual({ task: task('b'), index: 1 })
  })

  it('restores the task at its original position', () => {
    for (const id of ['a', 'b', 'c']) {
      const original = three()
      const deleted = tasksReducer(original, { type: 'delete', id })
      const restored = tasksReducer(deleted, { type: 'restore' })
      expect(restored.tasks).toEqual(original.tasks)
      expect(restored.lastDeleted).toBeNull()
    }
  })

  it('restores at the end if the list shrank in the meantime', () => {
    let s = tasksReducer(three(), { type: 'delete', id: 'c' })
    s = tasksReducer(s, { type: 'hydrate', tasks: [task('a')] })
    s = { ...s, lastDeleted: { task: task('c'), index: 2 } }
    s = tasksReducer(s, { type: 'restore' })
    expect(s.tasks.map((t) => t.id)).toEqual(['a', 'c'])
  })

  it('keeps only the most recent deletion', () => {
    let s = tasksReducer(three(), { type: 'delete', id: 'a' })
    s = tasksReducer(s, { type: 'delete', id: 'c' })
    expect(s.lastDeleted?.task.id).toBe('c')
  })

  it('restores a done task as done', () => {
    let s = stateWith([task('a', { done: true })])
    s = tasksReducer(s, { type: 'delete', id: 'a' })
    s = tasksReducer(s, { type: 'restore' })
    expect(s.tasks[0].done).toBe(true)
  })

  it('clears editingId when the edited task is deleted', () => {
    const s = tasksReducer(stateWith([task('a'), task('b')], { editingId: 'a' }), {
      type: 'delete',
      id: 'a',
    })
    expect(s.editingId).toBeNull()
  })

  it('keeps editingId when another task is deleted', () => {
    const s = tasksReducer(stateWith([task('a'), task('b')], { editingId: 'a' }), {
      type: 'delete',
      id: 'b',
    })
    expect(s.editingId).toBe('a')
  })

  it('ignores delete of an unknown id and restore with nothing deleted', () => {
    const before = three()
    expect(tasksReducer(before, { type: 'delete', id: 'nope' })).toBe(before)
    expect(tasksReducer(before, { type: 'restore' })).toBe(before)
  })

  it('does not duplicate a task if its id is already present on restore', () => {
    const s = stateWith([task('a')], { lastDeleted: { task: task('a'), index: 0 } })
    const r = tasksReducer(s, { type: 'restore' })
    expect(r.tasks).toHaveLength(1)
    expect(r.lastDeleted).toBeNull()
  })

  it('clearDeleted drops the undo entry', () => {
    const s = tasksReducer(three(), { type: 'delete', id: 'a' })
    expect(tasksReducer(s, { type: 'clearDeleted' }).lastDeleted).toBeNull()
  })
})

describe('hydrate', () => {
  it('replaces tasks and resets ui state', () => {
    const s = tasksReducer(
      stateWith([task('a')], { editingId: 'a', lastDeleted: { task: task('z'), index: 0 } }),
      { type: 'hydrate', tasks: [task('b'), task('c')] },
    )
    expect(s).toEqual({ tasks: [task('b'), task('c')], editingId: null, lastDeleted: null })
  })
})

describe('editing ui state', () => {
  it('startEdit sets editingId for an existing task only', () => {
    const before = stateWith([task('a')])
    expect(tasksReducer(before, { type: 'startEdit', id: 'a' }).editingId).toBe('a')
    expect(tasksReducer(before, { type: 'startEdit', id: 'nope' })).toBe(before)
  })

  it('cancelEdit clears editingId and leaves tasks alone', () => {
    const before = stateWith([task('a')], { editingId: 'a' })
    const s = tasksReducer(before, { type: 'cancelEdit' })
    expect(s.editingId).toBeNull()
    expect(s.tasks).toBe(before.tasks)
  })
})
