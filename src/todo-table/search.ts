import type { SearchSchemaInput } from '@tanstack/react-router'

const sorts = ['date', 'title'] as const
const directions = ['asc', 'desc'] as const
const statuses = ['all', 'open', 'done'] as const

export type TableSearch = {
  sort: (typeof sorts)[number]
  dir: (typeof directions)[number]
  status: (typeof statuses)[number]
  q: string
  page: number
}

export const defaultSearch: TableSearch = {
  sort: 'date',
  dir: 'asc',
  status: 'all',
  q: '',
  page: 1,
}

const oneOf = <T extends string>(
  allowed: ReadonlyArray<T>,
  value: unknown,
  fallback: T,
): T => allowed.find((option) => option === value) ?? fallback

/** Anyone can edit a URL: whatever is not valid falls back to its default. */
export function validateTableSearch(
  search: { [Key in keyof TableSearch]?: unknown } & SearchSchemaInput,
): TableSearch {
  const page = Number(search.page)
  return {
    sort: oneOf(sorts, search.sort, defaultSearch.sort),
    dir: oneOf(directions, search.dir, defaultSearch.dir),
    status: oneOf(statuses, search.status, defaultSearch.status),
    // The router parses ?q=2025 as a number.
    q: String(search.q ?? ''),
    page: Number.isInteger(page) && page > 0 ? page : defaultSearch.page,
  }
}
