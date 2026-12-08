import type { Filter, Task } from './types'

export function selectVisibleTasks(tasks: readonly Task[], filter: Filter): readonly Task[] {
  switch (filter) {
    case 'active':
      return tasks.filter((t) => !t.done)
    case 'done':
      return tasks.filter((t) => t.done)
    default:
      return tasks
  }
}

export function selectRemainingCount(tasks: readonly Task[]): number {
  let count = 0
  for (const t of tasks) if (!t.done) count++
  return count
}
