import { useEffect, useRef, useState } from 'react'
import { loadTasks, saveTasks, type Task } from './localStorage'

export const SAVE_DEBOUNCE_MS = 300

export interface DebouncedSaver {
  /** Schedules a save, replacing any pending one. */
  save(tasks: readonly Task[]): void
  /** Writes any pending save immediately. */
  flush(): void
  /** Drops any pending save. */
  cancel(): void
}

export function createDebouncedSaver(
  delay: number = SAVE_DEBOUNCE_MS,
  write: (tasks: readonly Task[]) => unknown = (tasks) => saveTasks(tasks),
): DebouncedSaver {
  let timer: ReturnType<typeof setTimeout> | undefined
  let pending: readonly Task[] | undefined

  const flush = () => {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    if (pending !== undefined) {
      const tasks = pending
      pending = undefined
      write(tasks)
    }
  }

  return {
    save(tasks) {
      pending = tasks
      if (timer !== undefined) clearTimeout(timer)
      timer = setTimeout(flush, delay)
    },
    flush,
    cancel() {
      if (timer !== undefined) clearTimeout(timer)
      timer = undefined
      pending = undefined
    },
  }
}

/**
 * Wires the store to localStorage: hydrates once on mount via `hydrate`, then
 * saves `tasks` (debounced) whenever they change. Pending writes are flushed
 * when the page is hidden or the component unmounts.
 */
export function usePersistence(tasks: readonly Task[], hydrate: (tasks: Task[]) => void): void {
  const [initial] = useState(tasks)
  const [saver] = useState(() => createDebouncedSaver())
  const hydrateRef = useRef(hydrate)

  useEffect(() => {
    hydrateRef.current = hydrate
  })

  useEffect(() => {
    hydrateRef.current(loadTasks())
    const onHide = () => saver.flush()
    window.addEventListener('pagehide', onHide)
    return () => {
      window.removeEventListener('pagehide', onHide)
      saver.flush()
    }
  }, [saver])

  useEffect(() => {
    // Do not overwrite stored data with the pre-hydration state.
    if (tasks === initial) return
    saver.save(tasks)
  }, [tasks, initial, saver])
}
