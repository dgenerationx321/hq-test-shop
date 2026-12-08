import { describe, expect, it } from 'vitest'
import { selectRemainingCount, selectVisibleTasks } from './selectors'
import type { Task } from './types'

const t = (id: string, done: boolean): Task => ({ id, title: id, done, createdAt: 1 })
const tasks = [t('a', false), t('b', true), t('c', false), t('d', true)]

describe('selectVisibleTasks', () => {
  it('all returns every task in order', () => {
    expect(selectVisibleTasks(tasks, 'all')).toEqual(tasks)
  })
  it('active returns only unfinished tasks', () => {
    expect(selectVisibleTasks(tasks, 'active').map((x) => x.id)).toEqual(['a', 'c'])
  })
  it('done returns only finished tasks', () => {
    expect(selectVisibleTasks(tasks, 'done').map((x) => x.id)).toEqual(['b', 'd'])
  })
  it('handles an empty list', () => {
    for (const f of ['all', 'active', 'done'] as const) {
      expect(selectVisibleTasks([], f)).toEqual([])
    }
  })
})

describe('selectRemainingCount', () => {
  it('counts unfinished tasks', () => expect(selectRemainingCount(tasks)).toBe(2))
  it('is 0 for an empty list', () => expect(selectRemainingCount([])).toBe(0))
  it('is 0 when everything is done', () => {
    expect(selectRemainingCount([t('a', true)])).toBe(0)
  })
})
