import { useEffect } from 'react'
import { useRouter } from '@tanstack/react-router'
import { useQueryErrorResetBoundary } from '@tanstack/react-query'

export function TodosPending() {
  return (
    <p role="status" className="mx-auto max-w-5xl px-6 py-16 text-muted">
      Loading todos…
    </p>
  )
}

export function TodosError() {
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
