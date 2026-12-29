import {
  Link,
  Outlet,
  createRootRouteWithContext,
  useRouter,
} from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { ReactQueryDevtoolsPanel } from '@tanstack/react-query-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import type { QueryClient } from '@tanstack/react-query'

import '../styles.css'

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient
}>()({
  component: RootComponent,
  notFoundComponent: NotFound,
})

function NotFound() {
  const router = useRouter()
  return (
    <section className="mx-auto max-w-5xl px-6 py-24">
      <p className="eyebrow">404</p>
      <h1 className="display mt-3 text-5xl text-white">Page not found</h1>
      <p className="mt-4 text-muted">
        Sorry, we couldn’t find the page you’re looking for.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Link to="/" className="btn-primary">
          Take me home
        </Link>
        <button
          type="button"
          onClick={() => router.history.back()}
          className="btn-ghost"
        >
          Go back
        </button>
      </div>
    </section>
  )
}

const navLink = 'border-b-2 py-4 text-sm font-semibold'
const activeLink = { className: 'border-white text-white' }
const inactiveLink = {
  className: 'border-transparent text-sand hover:text-white',
}

function RootComponent() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-black">
        <nav
          aria-label="Main"
          className="mx-auto flex max-w-5xl items-center gap-6 px-6"
        >
          <span className="mr-2 font-extrabold tracking-tight text-white">
            TWD <span className="text-router">+ TanStack</span>
          </span>
          <Link
            to="/"
            className={navLink}
            activeProps={activeLink}
            inactiveProps={inactiveLink}
            activeOptions={{ exact: true }}
          >
            Home
          </Link>
          <Link
            to="/todos"
            className={navLink}
            activeProps={activeLink}
            inactiveProps={inactiveLink}
          >
            Todos
          </Link>
          <Link
            to="/table"
            className={navLink}
            activeProps={activeLink}
            inactiveProps={inactiveLink}
            activeOptions={{ includeSearch: false }}
          >
            Table
          </Link>
        </nav>
      </header>
      <main className="page-glow flex-1">
        <Outlet />
      </main>
      <TanStackDevtools
        config={{ position: 'bottom-right' }}
        plugins={[
          {
            name: 'TanStack Router',
            render: <TanStackRouterDevtoolsPanel />,
          },
          {
            name: 'TanStack Query',
            render: <ReactQueryDevtoolsPanel />,
          },
        ]}
      />
    </div>
  )
}
