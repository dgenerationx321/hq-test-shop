import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { STORAGE_KEY, loadTasks, saveTasks, type Task } from './localStorage'
import { createDebouncedSaver } from './persist'

const task = (id: string, over: Partial<Task> = {}): Task => ({
  id,
  title: `Task ${id}`,
  done: false,
  createdAt: 1000,
  ...over,
})

function fakeStorage(initial?: string) {
  const data = new Map<string, string>()
  if (initial !== undefined) data.set(STORAGE_KEY, initial)
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  }
}

describe('loadTasks / saveTasks', () => {
  it('round-trips tasks', () => {
    const s = fakeStorage()
    const tasks = [task('a'), task('b', { done: true })]
    expect(saveTasks(tasks, s)).toBe(true)
    expect(loadTasks(s)).toEqual(tasks)
  })

  it('stores { version: 1, tasks } under hq-todo:v1', () => {
    const s = fakeStorage()
    saveTasks([task('a')], s)
    expect(JSON.parse(s.getItem('hq-todo:v1')!)).toEqual({ version: 1, tasks: [task('a')] })
  })

  it('returns an empty list when nothing is stored', () => {
    expect(loadTasks(fakeStorage())).toEqual([])
  })

  it('returns an empty list for corrupt JSON', () => {
    expect(loadTasks(fakeStorage('{not json'))).toEqual([])
  })

  it.each([['null'], ['42'], ['"x"'], ['[]']])('returns an empty list for %s', (raw) => {
    expect(loadTasks(fakeStorage(raw))).toEqual([])
  })

  it('returns an empty list for a wrong version', () => {
    expect(loadTasks(fakeStorage(JSON.stringify({ version: 2, tasks: [task('a')] })))).toEqual([])
  })

  it('returns an empty list when tasks is not an array', () => {
    expect(loadTasks(fakeStorage(JSON.stringify({ version: 1, tasks: {} })))).toEqual([])
  })

  it('drops invalid items and keeps valid ones', () => {
    const raw = JSON.stringify({
      version: 1,
      tasks: [
        task('ok'),
        null,
        'str',
        { id: 'x', title: 'no done', createdAt: 1 },
        { ...task('b'), title: 5 },
        { ...task('c'), createdAt: 'now' },
        { ...task('d'), id: '' },
        { ...task('e'), title: '   ' },
      ],
    })
    expect(loadTasks(fakeStorage(raw))).toEqual([task('ok')])
  })

  it('drops duplicate ids and caps title length', () => {
    const raw = JSON.stringify({
      version: 1,
      tasks: [task('a'), task('a', { title: 'dup' }), task('b', { title: 'x'.repeat(500) })],
    })
    const loaded = loadTasks(fakeStorage(raw))
    expect(loaded.map((t) => t.id)).toEqual(['a', 'b'])
    expect(loaded[1].title).toHaveLength(200)
  })

  it('does not throw when reading throws or storage is unavailable', () => {
    const throwing = {
      getItem: () => {
        throw new Error('denied')
      },
    }
    expect(loadTasks(throwing)).toEqual([])
    expect(loadTasks(null)).toEqual([])
  })

  it('does not throw on quota errors or unavailable storage when saving', () => {
    const full = {
      setItem: () => {
        throw new DOMException('full', 'QuotaExceededError')
      },
    }
    expect(saveTasks([task('a')], full)).toBe(false)
    expect(saveTasks([task('a')], null)).toBe(false)
  })
})

describe('createDebouncedSaver', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('writes only the latest value after the delay', () => {
    const write = vi.fn()
    const saver = createDebouncedSaver(300, write)
    saver.save([task('a')])
    vi.advanceTimersByTime(200)
    saver.save([task('a'), task('b')])
    vi.advanceTimersByTime(299)
    expect(write).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(write).toHaveBeenCalledTimes(1)
    expect(write).toHaveBeenCalledWith([task('a'), task('b')])
  })

  it('flush writes immediately and only once', () => {
    const write = vi.fn()
    const saver = createDebouncedSaver(300, write)
    saver.save([task('a')])
    saver.flush()
    vi.advanceTimersByTime(1000)
    expect(write).toHaveBeenCalledTimes(1)
  })

  it('cancel drops the pending write', () => {
    const write = vi.fn()
    const saver = createDebouncedSaver(300, write)
    saver.save([task('a')])
    saver.cancel()
    vi.advanceTimersByTime(1000)
    expect(write).not.toHaveBeenCalled()
  })
})
