import { useEffect, useRef, useState } from 'react'
import {
  Link,
  createFileRoute,
  stripSearchParams,
  useLocation,
} from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'

import { todosQueryOptions } from '#/api/queries'
import { TodosError, TodosPending } from '#/components/todos-status'
import { defaultSearch, validateTableSearch } from '#/todo-table/search'
import { selectRows } from '#/todo-table/select-rows'
import { useToggleTodo } from '#/todo-table/use-toggle-todo'
import type { Todo } from '#/api/todos'
import type { TableSearch } from '#/todo-table/search'

export const Route = createFileRoute('/table')({
  validateSearch: validateTableSearch,
  // Defaults stay out of the URL.
  search: { middlewares: [stripSearchParams(defaultSearch)] },
  loader: ({ context }) => context.queryClient.ensureQueryData(todosQueryOptions),
  component: TablePage,
  pendingComponent: TodosPending,
  errorComponent: TodosError,
})

const filters = [
  { status: 'all', label: 'All' },
  { status: 'open', label: 'Open' },
  { status: 'done', label: 'Done' },
] as const

function TablePage() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const { data: todos } = useSuspenseQuery(todosQueryOptions)
  const { toggle, saving, failed } = useToggleTodo()
  const { rows, counts, total, page, pages } = selectRows(todos, search)

  const goToPage = (next: number) =>
    navigate({ search: (prev) => ({ ...prev, page: next }) })

  return (
    <section className="mx-auto max-w-5xl px-6 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display display-gradient pb-1 text-5xl">Todo table</h1>
          <p className="mt-3 text-muted">
            The view lives in the URL: share it, reload it or go back.
          </p>
        </div>
        <p role="status" className="min-h-6 font-mono text-sm text-form">
          {saving && 'Saving…'}
        </p>
      </header>

      <CurrentUrl />

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Filter by status" className="flex gap-2">
          {filters.map(({ status, label }) => (
            <Link
              key={status}
              from={Route.fullPath}
              search={(prev) => ({ ...prev, status, page: 1 })}
              className={`btn-ghost ${search.status === status ? 'border-router! bg-router/15 text-white!' : ''}`}
              aria-current={search.status === status ? 'true' : undefined}
            >
              {label}
              <span className="font-mono text-xs text-router">
                {counts[status]}
              </span>
            </Link>
          ))}
        </nav>
        <SearchBox
          value={search.q}
          onChange={(q) =>
            navigate({
              search: (prev) => ({ ...prev, q, page: 1 }),
              // One history entry per filter, not one per key.
              replace: true,
            })
          }
        />
      </div>

      {failed && (
        <p
          role="alert"
          className="panel mt-5 border-danger/50 px-4 py-3 text-sm text-danger"
        >
          Could not update "{failed.title}". The change was undone.
        </p>
      )}

      <div className="panel mt-5 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Todos</caption>
          <thead className="border-b border-line bg-raised">
            <tr>
              <th scope="col" className="w-16 px-5 py-3">
                <span className="eyebrow">Done</span>
              </th>
              <SortableHeader column="title" label="Title" />
              <SortableHeader column="date" label="Date" />
              <th scope="col" className="w-32 px-5 py-3">
                <span className="eyebrow">Status</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((todo) => (
              <TodoRow key={todo.id} todo={todo} onToggle={() => toggle(todo)} />
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="px-6 py-12 text-center text-muted">
            <p>No todos match this view.</p>
            <Link to="/table" className="btn-ghost mt-4">
              Clear filters
            </Link>
          </div>
        )}
      </div>

      <nav
        aria-label="Pages"
        className="mt-4 flex items-center justify-between gap-4"
      >
        <p className="font-mono text-xs text-muted">
          Page {page} of {pages} · {total} {total === 1 ? 'todo' : 'todos'}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-ghost"
            disabled={page === 1}
            onClick={() => goToPage(page - 1)}
          >
            Previous
          </button>
          <button
            type="button"
            className="btn-ghost"
            disabled={page === pages}
            onClick={() => goToPage(page + 1)}
          >
            Next
          </button>
        </div>
      </nav>
    </section>
  )
}

function CurrentUrl() {
  const href = useLocation({ select: (location) => location.href })
  return (
    <div className="panel mt-6 flex items-center gap-3 bg-black px-4 py-3">
      <span className="eyebrow">URL</span>
      <code
        aria-label="Current URL"
        role="group"
        className="min-w-0 font-mono text-sm break-all text-router"
      >
        {href}
      </code>
    </div>
  )
}

function SearchBox({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  // Navigation is asynchronous, so the text is kept here while typing. The URL
  // only wins when something else changed it, such as the back button.
  const [text, setText] = useState(value)
  const sent = useRef(value)

  useEffect(() => {
    if (value !== sent.current) {
      sent.current = value
      setText(value)
    }
  }, [value])

  return (
    <input
      type="search"
      aria-label="Search todos"
      placeholder="Search todos"
      value={text}
      onChange={(event) => {
        sent.current = event.target.value
        setText(event.target.value)
        onChange(event.target.value)
      }}
      className="field sm:w-64"
    />
  )
}

function SortableHeader({
  column,
  label,
}: {
  column: TableSearch['sort']
  label: string
}) {
  const { sort, dir } = Route.useSearch()
  const navigate = Route.useNavigate()
  const active = sort === column
  const Icon = !active ? ArrowUpDown : dir === 'asc' ? ArrowUp : ArrowDown

  return (
    <th
      scope="col"
      aria-sort={
        !active ? undefined : dir === 'asc' ? 'ascending' : 'descending'
      }
      className={`px-5 py-3 ${column === 'date' ? 'w-40' : ''}`}
    >
      <button
        type="button"
        onClick={() =>
          navigate({
            search: (prev) => ({
              ...prev,
              sort: column,
              dir: active && dir === 'asc' ? 'desc' : 'asc',
              page: 1,
            }),
          })
        }
        className={`eyebrow inline-flex items-center gap-1.5 ${active ? 'text-router!' : ''}`}
      >
        {label}
        <Icon size={14} aria-hidden="true" />
      </button>
    </th>
  )
}

function TodoRow({ todo, onToggle }: { todo: Todo; onToggle: () => void }) {
  return (
    <tr className="border-b border-line transition-colors last:border-0 hover:bg-raised/60">
      <td className="px-5 py-3">
        <input
          type="checkbox"
          aria-label={`Complete ${todo.title}`}
          checked={Boolean(todo.done)}
          onChange={onToggle}
          className="size-5 cursor-pointer accent-router"
        />
      </td>
      <th scope="row" className="px-5 py-3 font-normal">
        <span
          className={`font-semibold ${todo.done ? 'text-muted line-through' : 'text-white'}`}
        >
          {todo.title}
        </span>
        <span className="mt-0.5 hidden text-xs text-muted sm:block">
          {todo.description}
        </span>
      </th>
      <td className="px-5 py-3 font-mono text-xs whitespace-nowrap">
        {todo.date}
      </td>
      <td className="px-5 py-3">
        <span
          className={`rounded-md px-2 py-1 font-mono text-xs ${todo.done ? 'bg-router/20 text-router' : 'bg-query/15 text-query'}`}
        >
          {todo.done ? 'Done' : 'Open'}
        </span>
      </td>
    </tr>
  )
}
