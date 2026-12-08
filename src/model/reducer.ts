import { MAX_TITLE_LENGTH, type TasksAction, type TasksState } from './types'

export const initialState: TasksState = {
  tasks: [],
  editingId: null,
  lastDeleted: null,
}

/** Trims and caps a title; returns null when nothing is left. */
export function normalizeTitle(title: string): string | null {
  const trimmed = title.trim().slice(0, MAX_TITLE_LENGTH).trim()
  return trimmed === '' ? null : trimmed
}

export function tasksReducer(state: TasksState, action: TasksAction): TasksState {
  switch (action.type) {
    case 'add': {
      const title = normalizeTitle(action.title)
      if (title === null) return state
      if (state.tasks.some((t) => t.id === action.id)) return state
      const task = { id: action.id, title, done: false, createdAt: action.createdAt }
      return { ...state, tasks: [task, ...state.tasks] }
    }

    case 'edit': {
      if (!state.tasks.some((t) => t.id === action.id)) return state
      const title = normalizeTitle(action.title)
      // An empty edit is rejected: keep the old title and leave edit mode.
      const tasks =
        title === null
          ? state.tasks
          : state.tasks.map((t) => (t.id === action.id && t.title !== title ? { ...t, title } : t))
      return { ...state, tasks, editingId: null }
    }

    case 'toggle': {
      if (!state.tasks.some((t) => t.id === action.id)) return state
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t)),
      }
    }

    case 'delete': {
      const index = state.tasks.findIndex((t) => t.id === action.id)
      if (index === -1) return state
      return {
        tasks: state.tasks.filter((t) => t.id !== action.id),
        editingId: state.editingId === action.id ? null : state.editingId,
        lastDeleted: { task: state.tasks[index], index },
      }
    }

    case 'restore': {
      const deleted = state.lastDeleted
      if (deleted === null) return state
      if (state.tasks.some((t) => t.id === deleted.task.id)) {
        return { ...state, lastDeleted: null }
      }
      const index = Math.min(deleted.index, state.tasks.length)
      const tasks = [...state.tasks.slice(0, index), deleted.task, ...state.tasks.slice(index)]
      return { ...state, tasks, lastDeleted: null }
    }

    case 'hydrate':
      return { tasks: action.tasks, editingId: null, lastDeleted: null }

    case 'startEdit':
      if (!state.tasks.some((t) => t.id === action.id)) return state
      return state.editingId === action.id ? state : { ...state, editingId: action.id }

    case 'cancelEdit':
      return state.editingId === null ? state : { ...state, editingId: null }

    case 'clearDeleted':
      return state.lastDeleted === null ? state : { ...state, lastDeleted: null }

    default:
      return state
  }
}
