/* eslint-disable react-refresh/only-export-components -- the provider and its hooks share one context and live together by design */
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react'
import { usePersistence } from '../storage/persist'
import { initialState, tasksReducer } from './reducer'
import type { TasksAction, TasksState } from './types'

interface TasksContextValue {
  state: TasksState
  dispatch: Dispatch<TasksAction>
}

const TasksContext = createContext<TasksContextValue | null>(null)

export function TasksProvider({
  children,
  persist = true,
}: {
  children: ReactNode
  /** Hydrate from and save to localStorage. Disable in tests that don't need it. */
  persist?: boolean
}) {
  const [state, dispatch] = useReducer(tasksReducer, initialState)
  const hydrate = useCallback(
    (tasks: TasksState['tasks']) => {
      if (persist) dispatch({ type: 'hydrate', tasks })
    },
    [persist],
  )
  usePersistence(persist ? state.tasks : EMPTY, hydrate)
  const value = useMemo(() => ({ state, dispatch }), [state])
  return <TasksContext.Provider value={value}>{children}</TasksContext.Provider>
}

const EMPTY: TasksState['tasks'] = []

function useTasksContext(): TasksContextValue {
  const ctx = useContext(TasksContext)
  if (ctx === null) throw new Error('useTasks must be used within a TasksProvider')
  return ctx
}

/** Current state: tasks, editingId and lastDeleted (for undo). */
export function useTasksState(): TasksState {
  return useTasksContext().state
}

export function useTasksDispatch(): Dispatch<TasksAction> {
  return useTasksContext().dispatch
}

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/** Convenience action creators bound to dispatch. */
export function useTaskActions() {
  const dispatch = useTasksDispatch()
  return useMemo(
    () => ({
      add: (title: string) =>
        dispatch({ type: 'add', id: newId(), title, createdAt: Date.now() }),
      edit: (id: string, title: string) => dispatch({ type: 'edit', id, title }),
      toggle: (id: string) => dispatch({ type: 'toggle', id }),
      remove: (id: string) => dispatch({ type: 'delete', id }),
      restore: () => dispatch({ type: 'restore' }),
      startEdit: (id: string) => dispatch({ type: 'startEdit', id }),
      cancelEdit: () => dispatch({ type: 'cancelEdit' }),
      clearDeleted: () => dispatch({ type: 'clearDeleted' }),
    }),
    [dispatch],
  )
}
