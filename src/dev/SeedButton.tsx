import { useTasksDispatch } from '../model/store'
import { makeSeedTasks, SEED_COUNT } from './seed'

/** Dev-only control: replaces the list with 10,000 sample tasks. */
export default function SeedButton() {
  const dispatch = useTasksDispatch()
  return (
    <button
      type="button"
      className="seed-button"
      onClick={() => dispatch({ type: 'hydrate', tasks: makeSeedTasks() })}
    >
      Load {SEED_COUNT.toLocaleString('en-US')} sample tasks (dev)
    </button>
  )
}
