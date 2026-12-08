// Structurally identical to the Task contract in the spec; swap for the
// import from src/model once that module lands.
export interface Task {
  id: string
  title: string
  done: boolean
  createdAt: number
}

export const STORAGE_KEY = 'hq-todo:v1'
export const STORAGE_VERSION = 1
export const MAX_TITLE_LENGTH = 200

type ReadableStorage = Pick<Storage, 'getItem'>
type WritableStorage = Pick<Storage, 'setItem'>

function defaultStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    // Accessing localStorage can throw (e.g. blocked cookies).
    return null
  }
}

function parseTask(value: unknown): Task | null {
  if (typeof value !== 'object' || value === null) return null
  const { id, title, done, createdAt } = value as Record<string, unknown>
  if (typeof id !== 'string' || id === '') return null
  if (typeof title !== 'string') return null
  if (typeof done !== 'boolean') return null
  if (typeof createdAt !== 'number' || !Number.isFinite(createdAt)) return null
  const trimmed = title.trim()
  if (trimmed === '') return null
  return { id, title: trimmed.slice(0, MAX_TITLE_LENGTH), done, createdAt }
}

/**
 * Reads tasks from storage. Never throws: corrupt JSON, a wrong version or a
 * wrong shape yields an empty list; invalid or duplicate items are dropped.
 */
export function loadTasks(storage: ReadableStorage | null = defaultStorage()): Task[] {
  if (!storage) return []
  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return []
  }
  if (raw === null) return []

  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return []
  }
  if (typeof data !== 'object' || data === null) return []
  const { version, tasks } = data as Record<string, unknown>
  if (version !== STORAGE_VERSION || !Array.isArray(tasks)) return []

  const seen = new Set<string>()
  const result: Task[] = []
  for (const item of tasks) {
    const task = parseTask(item)
    if (task && !seen.has(task.id)) {
      seen.add(task.id)
      result.push(task)
    }
  }
  return result
}

/**
 * Writes tasks to storage. Never throws; returns false when the write failed
 * (quota exceeded, storage unavailable, serialisation error).
 */
export function saveTasks(
  tasks: readonly Task[],
  storage: WritableStorage | null = defaultStorage(),
): boolean {
  if (!storage) return false
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, tasks }))
    return true
  } catch {
    return false
  }
}
