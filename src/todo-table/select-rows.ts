import type { Todo } from '#/api/todos'
import type { TableSearch } from './search'

export const PAGE_SIZE = 5

/** The rows of the current page, and the numbers around the table. */
export function selectRows(todos: Array<Todo>, search: TableSearch) {
  const text = search.q.trim().toLowerCase()
  const matching = todos.filter((todo) =>
    `${todo.title} ${todo.description}`.toLowerCase().includes(text),
  )
  const done = matching.filter((todo) => todo.done)
  const open = matching.filter((todo) => !todo.done)
  const visible = { all: matching, open, done }[search.status]

  const direction = search.dir === 'asc' ? 1 : -1
  const sorted = [...visible].sort(
    (a, b) => direction * a[search.sort].localeCompare(b[search.sort]),
  )

  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const page = Math.min(search.page, pages)
  const start = (page - 1) * PAGE_SIZE

  return {
    rows: sorted.slice(start, start + PAGE_SIZE),
    counts: { all: matching.length, open: open.length, done: done.length },
    total: sorted.length,
    page,
    pages,
  }
}
