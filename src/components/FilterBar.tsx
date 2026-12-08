import type { Filter } from '../model/types'
import './FilterBar.css'

const OPTIONS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'done', label: 'Done' },
]

interface FilterBarProps {
  filter: Filter
  onChange: (filter: Filter) => void
  remaining: number
}

export function FilterBar({ filter, onChange, remaining }: FilterBarProps) {
  return (
    <div className="filter-bar">
      <fieldset className="filter-bar__group">
        <legend className="visually-hidden">Filter tasks</legend>
        {OPTIONS.map((o) => (
          <label key={o.value} className="filter-bar__option">
            <input
              type="radio"
              name="task-filter"
              className="filter-bar__radio"
              value={o.value}
              checked={filter === o.value}
              onChange={() => onChange(o.value)}
            />
            <span className="filter-bar__label">{o.label}</span>
          </label>
        ))}
      </fieldset>
      <p className="filter-bar__count" aria-live="polite">
        {remaining} left
      </p>
    </div>
  )
}
