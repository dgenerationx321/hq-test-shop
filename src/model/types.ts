export interface Task {
  id: string
  title: string
  done: boolean
  createdAt: number
}

export type Filter = 'all' | 'active' | 'done'

export const MAX_TITLE_LENGTH = 200

export interface DeletedTask {
  task: Task
  /** Position in the list at the time of deletion. */
  index: number
}

export interface TasksState {
  tasks: Task[]
  /** Id of the task currently being edited inline, if any. */
  editingId: string | null
  /** Most recently deleted task, kept for undo. */
  lastDeleted: DeletedTask | null
}

export type TasksAction =
  | { type: 'add'; id: string; title: string; createdAt: number }
  | { type: 'edit'; id: string; title: string }
  | { type: 'toggle'; id: string }
  | { type: 'delete'; id: string }
  | { type: 'restore' }
  | { type: 'hydrate'; tasks: Task[] }
  | { type: 'startEdit'; id: string }
  | { type: 'cancelEdit' }
  | { type: 'clearDeleted' }
