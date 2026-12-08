import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react'
import { MAX_TITLE_LENGTH, type Task } from '../model/types'
import './TaskRow.css'

export interface TaskRowActions {
  toggle: (id: string) => void
  remove: (id: string) => void
  startEdit: (id: string) => void
  edit: (id: string, title: string) => void
  cancelEdit: () => void
}

export interface TaskRowProps {
  task: Task
  /** Zero-based position within the visible (filtered) list. */
  index: number
  /** Size of the visible (filtered) list. */
  setSize: number
  isEditing: boolean
  actions: TaskRowActions
  /** Unsaved edit text by task id; lives in the list so it survives unmounting. */
  drafts: Map<string, string>
  /** Distance from the top of the virtual list, in px. Omit when not virtualized. */
  start?: number
  /** Ref callback from the virtualizer that measures this row. */
  measureRef?: (node: Element | null) => void
}

function TaskRowImpl({
  task,
  index,
  setSize,
  isEditing,
  actions,
  drafts,
  start,
  measureRef,
}: TaskRowProps) {
  const editButton = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)
  const titleId = `task-title-${task.id}`

  // After Enter/Esc leaves edit mode, put focus back where the edit started.
  useEffect(() => {
    if (!isEditing && restoreFocus.current) {
      restoreFocus.current = false
      editButton.current?.focus()
    }
  }, [isEditing])

  const style: CSSProperties | undefined =
    start === undefined ? undefined : { transform: `translateY(${start}px)` }

  return (
    <li
      ref={measureRef}
      data-index={index}
      className={`task-row${task.done ? ' task-row--done' : ''}${
        isEditing ? ' task-row--editing' : ''
      }`}
      style={style}
      aria-setsize={setSize}
      aria-posinset={index + 1}
    >
      <input
        type="checkbox"
        className="task-row__check"
        checked={task.done}
        onChange={() => actions.toggle(task.id)}
        aria-labelledby={titleId}
      />
      <div className="task-row__body">
        {isEditing ? (
          <TaskEditor
            task={task}
            drafts={drafts}
            actions={actions}
            onFinish={() => {
              restoreFocus.current = true
            }}
          />
        ) : null}
        {/* Always present so the checkbox keeps its label; shown as the row title unless editing. */}
        <span
          id={titleId}
          className="task-row__title"
          hidden={isEditing}
          onDoubleClick={() => actions.startEdit(task.id)}
        >
          {task.title}
        </span>
      </div>
      {isEditing ? null : (
        <div className="task-row__actions">
          <button
            type="button"
            ref={editButton}
            className="task-row__btn"
            onClick={() => actions.startEdit(task.id)}
            aria-label={`Edit "${task.title}"`}
          >
            Edit
          </button>
          <button
            type="button"
            className="task-row__btn task-row__btn--danger"
            onClick={() => actions.remove(task.id)}
            aria-label={`Delete "${task.title}"`}
          >
            Delete
          </button>
        </div>
      )}
    </li>
  )
}

function TaskEditor({
  task,
  drafts,
  actions,
  onFinish,
}: {
  task: Task
  drafts: Map<string, string>
  actions: TaskRowActions
  onFinish: () => void
}) {
  const [value, setValue] = useState(() => drafts.get(task.id) ?? task.title)
  const input = useRef<HTMLInputElement>(null)
  // True once the edit is saved, cancelled or unmounted, so the blur that
  // follows (or a scroll unmounting a focused input) cannot save twice.
  const finished = useRef(false)

  useLayoutEffect(() => {
    finished.current = false
    return () => {
      finished.current = true
    }
  }, [])

  useEffect(() => {
    const el = input.current
    if (!el) return
    el.focus()
    if (!drafts.has(task.id)) el.select()
  }, [drafts, task.id])

  const save = (refocus: boolean) => {
    if (finished.current) return
    finished.current = true
    drafts.delete(task.id)
    if (refocus) onFinish()
    // The reducer keeps the old title when the new one is empty.
    actions.edit(task.id, value)
  }

  const cancel = () => {
    if (finished.current) return
    finished.current = true
    drafts.delete(task.id)
    onFinish()
    actions.cancelEdit()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      save(true)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      cancel()
    }
  }

  return (
    <input
      ref={input}
      type="text"
      className="task-row__input"
      value={value}
      maxLength={MAX_TITLE_LENGTH}
      aria-label="Task title"
      onChange={(e) => {
        setValue(e.target.value)
        drafts.set(task.id, e.target.value)
      }}
      onKeyDown={onKeyDown}
      onBlur={() => save(false)}
    />
  )
}

const TaskRow = memo(TaskRowImpl)
export default TaskRow
