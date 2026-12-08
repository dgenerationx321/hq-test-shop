import { useCallback, useRef } from 'react'
import { defaultRangeExtractor, useVirtualizer, type Range } from '@tanstack/react-virtual'
import { useTaskActions, useTasksState } from '../model/store'
import type { Filter, Task } from '../model/types'
import EmptyState from './EmptyState'
import TaskRow from './TaskRow'
import './TaskList.css'

const ESTIMATED_ROW_HEIGHT = 53

export interface TaskListProps {
  /** The already filtered tasks to show. */
  tasks: readonly Task[]
  /** Used to pick the empty-state message. */
  filter?: Filter
}

export default function TaskList({ tasks, filter = 'all' }: TaskListProps) {
  const { editingId } = useTasksState()
  const actions = useTaskActions()
  const scroller = useRef<HTMLDivElement>(null)
  const drafts = useRef(new Map<string, string>()).current
  const focusedId = useRef<string | null>(null)

  // Latest values for the range extractor, which must keep a stable identity.
  const latest = useRef({ tasks, editingId })
  latest.current = { tasks, editingId }

  // Rows being edited or holding focus stay mounted while scrolled away.
  const rangeExtractor = useCallback((range: Range) => {
    const indexes = defaultRangeExtractor(range)
    const { tasks: list, editingId: editing } = latest.current
    const pinned = new Set<number>()
    for (const id of [editing, focusedId.current]) {
      if (id === null) continue
      const i = list.findIndex((t) => t.id === id)
      if (i !== -1 && !indexes.includes(i)) pinned.add(i)
    }
    return pinned.size === 0 ? indexes : [...indexes, ...pinned].sort((a, b) => a - b)
  }, [])

  // eslint-disable-next-line react-hooks/incompatible-library -- known TanStack Virtual limitation; rows are memoized by their own props, not the virtualizer's functions
  const virtualizer = useVirtualizer({
    count: tasks.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => ESTIMATED_ROW_HEIGHT,
    getItemKey: (index) => tasks[index]?.id ?? index,
    overscan: 8,
    rangeExtractor,
  })

  if (tasks.length === 0) return <EmptyState filter={filter} />

  return (
    <div ref={scroller} className="task-list" data-testid="task-list-scroller">
      <ul
        className="task-list__rows"
        aria-label="Tasks"
        style={{ height: virtualizer.getTotalSize() }}
        onFocus={(e) => {
          const li = (e.target as HTMLElement).closest<HTMLElement>('li[data-index]')
          const task = li ? tasks[Number(li.dataset.index)] : undefined
          focusedId.current = task ? task.id : null
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) focusedId.current = null
        }}
      >
        {virtualizer.getVirtualItems().map((item) => {
          const task = tasks[item.index]
          return (
            <TaskRow
              key={task.id}
              task={task}
              index={item.index}
              setSize={tasks.length}
              isEditing={task.id === editingId}
              actions={actions}
              drafts={drafts}
              start={item.start}
              measureRef={virtualizer.measureElement}
            />
          )
        })}
      </ul>
    </div>
  )
}
