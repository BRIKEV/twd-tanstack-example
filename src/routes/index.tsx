import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'

export const Route = createFileRoute('/')({ component: Home })

const libraries = [
  {
    name: 'Router',
    accent: 'text-router',
    text: 'File routes, and a loader that has the todos ready before the page renders.',
    code: "createFileRoute('/todos')",
  },
  {
    name: 'Query',
    accent: 'text-query',
    text: 'One cache for the loader and the page, refreshed after every change.',
    code: "queryKey: ['todos']",
  },
  {
    name: 'Form',
    accent: 'text-form',
    text: 'Validation for each field, and a submit button that knows its state.',
    code: '<form.Field name="title">',
  },
]

function Home() {
  const [count, setCount] = useState(0)

  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <p className="eyebrow">Test While Developing</p>
      <h1 className="display display-gradient mt-3 pb-2 text-5xl sm:text-7xl">
        Welcome to TWD
      </h1>
      <p className="mt-5 max-w-xl text-lg">
        A TanStack Router + Query + Form demo, tested with TWD.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => setCount((c) => c + 1)}
          className="btn-primary"
        >
          Count is {count}
        </button>
        <Link to="/todos" className="btn-ghost py-2.5">
          Open the todos <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <ul className="mt-16 grid gap-4 md:grid-cols-3">
        {libraries.map((library) => (
          <li key={library.name} className="panel p-5">
            <h2 className={`text-xl font-extrabold ${library.accent}`}>
              {library.name}
            </h2>
            <p className="mt-2 text-sm text-muted">{library.text}</p>
            <code className="mt-4 block truncate rounded-md bg-ink px-3 py-2 font-mono text-xs">
              {library.code}
            </code>
          </li>
        ))}
      </ul>
    </section>
  )
}
