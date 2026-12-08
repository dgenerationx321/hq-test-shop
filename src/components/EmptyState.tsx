import type { Filter } from '../model/types'

const COPY: Record<Filter, { title: string; hint: string }> = {
  all: { title: 'Nothing to do yet', hint: 'Add your first task above and it will show up here.' },
  active: { title: 'All caught up', hint: 'Every task is done. Add a new one or enjoy the quiet.' },
  done: { title: 'Nothing completed yet', hint: 'Tick a task off and it will land here.' },
}

export default function EmptyState({ filter = 'all' }: { filter?: Filter }) {
  const { title, hint } = COPY[filter]
  return (
    <div className="empty-state">
      <p className="empty-state__title">{title}</p>
      <p className="empty-state__hint">{hint}</p>
    </div>
  )
}
