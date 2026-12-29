import { useEffect } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import {
  useMutation,
  useQueryClient,
  useQueryErrorResetBoundary,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { useForm } from '@tanstack/react-form'
import { Trash2 } from 'lucide-react'

import { todosQueryOptions } from '#/api/queries'
import { createTodo, deleteTodo } from '#/api/todos'
import type { NewTodo, Todo } from '#/api/todos'

export const Route = createFileRoute('/todos')({
  loader: ({ context }) => context.queryClient.ensureQueryData(todosQueryOptions),
  component: TodosPage,
  pendingComponent: TodosPending,
  errorComponent: TodosError,
})

function TodosPending() {
  return (
    <p role="status" className="mx-auto max-w-5xl px-6 py-16 text-muted">
      Loading todos…
    </p>
  )
}

function TodosError() {
  const router = useRouter()
  const { reset } = useQueryErrorResetBoundary()

  // Lets useSuspenseQuery fetch again once the route is retried.
  useEffect(() => reset(), [reset])

  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <div role="alert" className="panel border-danger/40 p-6">
        <h1 className="text-xl font-bold text-white">Could not load the todos</h1>
        <p className="mt-2 text-muted">The API did not answer as expected.</p>
        <button
          type="button"
          onClick={() => router.invalidate()}
          className="btn-ghost mt-5"
        >
          Try again
        </button>
      </div>
    </section>
  )
}

function TodosPage() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-12">
      <header>
        <h1 className="display display-gradient pb-1 text-5xl">Todos</h1>
        <p className="mt-3 text-muted">
          Powered by TanStack Router loaders, Query, and Form.
        </p>
      </header>

      <div className="mt-8 grid items-start gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <CreateTodoForm />
        <TodoList />
      </div>
    </section>
  )
}

function CreateTodoForm() {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (body: NewTodo) => createTodo(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: todosQueryOptions.queryKey })
    },
  })

  const form = useForm({
    defaultValues: { title: '', description: '', date: '' } as NewTodo,
    onSubmit: async ({ value, formApi }) => {
      try {
        await mutation.mutateAsync(value)
        formApi.reset()
      } catch {
        // mutation.isError shows the message; the form keeps what was typed.
      }
    },
  })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        e.stopPropagation()
        form.handleSubmit()
      }}
      className="panel space-y-4 p-6"
    >
      <form.Field
        name="title"
        validators={{
          onChange: ({ value }) =>
            !value ? 'Title is required' : undefined,
        }}
      >
        {(field) => (
          <div className="flex flex-col gap-1">
            <label htmlFor={field.name} className="text-sm font-medium text-white">
              Title
            </label>
            <input
              id={field.name}
              name={field.name}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              className="field"
            />
            <FieldError errors={field.state.meta.errors} />
          </div>
        )}
      </form.Field>

      <form.Field
        name="description"
        validators={{
          onChange: ({ value }) =>
            !value ? 'Description is required' : undefined,
        }}
      >
        {(field) => (
          <div className="flex flex-col gap-1">
            <label htmlFor={field.name} className="text-sm font-medium text-white">
              Description
            </label>
            <textarea
              id={field.name}
              name={field.name}
              rows={2}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              className="field"
            />
            <FieldError errors={field.state.meta.errors} />
          </div>
        )}
      </form.Field>

      <form.Field
        name="date"
        validators={{
          onChange: ({ value }) =>
            !value ? 'Date is required' : undefined,
        }}
      >
        {(field) => (
          <div className="flex flex-col gap-1">
            <label htmlFor={field.name} className="text-sm font-medium text-white">
              Date
            </label>
            <input
              id={field.name}
              name={field.name}
              type="text"
              placeholder="YYYY-MM-DD"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              className="field"
            />
            <FieldError errors={field.state.meta.errors} />
          </div>
        )}
      </form.Field>

      <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting]}>
        {([canSubmit, isSubmitting]) => (
          <button
            type="submit"
            disabled={!canSubmit || mutation.isPending}
            className="btn-primary w-full"
          >
            {isSubmitting || mutation.isPending ? 'Creating…' : 'Create Todo'}
          </button>
        )}
      </form.Subscribe>

      {mutation.isError && (
        <p role="alert" className="text-sm text-danger">
          Could not create the todo. Try again.
        </p>
      )}
    </form>
  )
}

function FieldError({ errors }: { errors: Array<unknown> }) {
  if (!errors.length) return null
  return (
    <p className="text-sm text-danger">
      {errors.map((e) => String(e)).join(', ')}
    </p>
  )
}

function TodoList() {
  const { data: todos } = useSuspenseQuery(todosQueryOptions)

  if (todos.length === 0) {
    return (
      <p className="panel border-dashed px-6 py-12 text-center text-muted">
        No todos yet. Create the first one!
      </p>
    )
  }

  return (
    <ul className="space-y-3">
      {todos.map((todo) => (
        <TodoItem key={todo.id} todo={todo} />
      ))}
    </ul>
  )
}

function TodoItem({ todo }: { todo: Todo }) {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: () => deleteTodo(todo.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: todosQueryOptions.queryKey })
    },
  })

  return (
    <li className="panel p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-semibold break-words text-white">{todo.title}</h2>
          <p className="mt-1 text-sm break-words text-muted">{todo.description}</p>
          <p className="mt-3 font-mono text-xs text-query">Date: {todo.date}</p>
        </div>
        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          aria-label="Delete"
          className="btn-ghost shrink-0"
        >
          <Trash2 size={16} aria-hidden="true" />
          Delete
        </button>
      </div>
      {mutation.isError && (
        <p role="alert" className="mt-3 text-sm text-danger">
          Could not delete "{todo.title}". Try again.
        </p>
      )}
    </li>
  )
}
