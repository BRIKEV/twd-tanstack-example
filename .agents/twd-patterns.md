# TWD Project Patterns

## Project Configuration

- **Framework**: React + TanStack Router
- **Vite base path**: /
- **Dev server port**: 3000
- **App URL**: http://localhost:3000
- **Dev command**: npm run dev (`npm run serve:dev` also starts json-server, for using the app by hand)
- **Default branch**: main
- **Entry point**: src/main.tsx
- **Public folder**: public/
- **Type-check command**: npm run type-check
- **Test lint**: npm run lint:twd
- **Closing run**: full suite

### Runner Commands

twd-cli drives its own headless browser and starts the Vite app from `webServer` in `twd.config.json`. No API is needed: the tests mock every request.

```bash
# Run all tests
npm run test:ci

# Run specific tests by name (matches "suite > test", case-insensitive; repeatable)
npx twd-cli run --test "should display the todo list"
npx twd-cli run --test "should create" --test "should delete"

# Only the tests this branch added or changed
npx twd-cli run --changed-since origin/main

# Record a run to video (one clip per matched test, needs ffmpeg)
npx twd-cli run --record --test "should display the todo list"

# Lint TWD tests, applying the safe fixes (no dev server needed)
npx twd-lint --fix
```

Every run writes `.twd/report/`: `run.json` (the result), `summary.md` and `index.html`. The folder is replaced on each run.

## Standard Imports

```typescript
import { twd, userEvent, screenDom, expect } from "twd-js";
import { describe, it, beforeEach, afterEach } from "twd-js/runner";
import { queryClient } from "#/query-client";
```

## Visit Paths

```typescript
await twd.visit("/");
await twd.visit("/todos");
await twd.visit("/table?status=open&sort=title&page=2");
```

The `/table` route keeps its sorting, filter, search and page in typed search params. Defaults are left out of the URL and invalid values fall back to them. The page shows its own URL (`findByLabelText("Current URL")`), so a test can check it.

## Standard beforeEach / afterEach

```typescript
beforeEach(() => {
  twd.clearRequestMockRules();
  queryClient.clear();
});

afterEach(() => {
  twd.clearRequestMockRules();
});
```

## Server-State Cache

This project uses **TanStack Query**. `twd.visit(...)` is an SPA navigation (no page reload), so the cache survives between tests. Tests **must** clear it in `beforeEach`. Otherwise the page renders the previous test's data, no request is sent, and the test fails with "getTodoList never requested" even though the mock is registered correctly.

The cache is exposed as a module-level singleton at: `#/query-client` (`src/query-client.ts`)

Component state needs no reset: `twd.visit()` to the current route goes through an unknown route first, so the page mounts again.

After a create or a delete the page loads the list again. Mock `GET /api/todos` with the new list before the action, and use `findBy*` or `twd.waitFor` after it.

## Optimistic Updates

`/table` changes the cache before `PATCH /todos/{id}` answers. Give that mock a `delay` to check the state in between, and wait for the end with `twd.waitFor` or a `findBy*` with a longer `timeout`.

## Coverage

With `CI=true`, `vite.config.ts` turns off route code splitting and devtools console piping in the dev server. Without that, istanbul misses the route components.

## Contract Validation

`twd.config.json` validates mocks under `/api` against `contracts/todos-3.0.json` in strict `error` mode: a mock response that does not match the spec fails the run.

## API Service Types

Service/API types are located in: `src/api/`

Read files in this folder to understand endpoint URLs and response shapes when writing mock data.

## Portals and Dialogs

Use `screenDomGlobal` instead of `screenDom` for elements rendered in portals (modals, dropdowns, tooltips):

```typescript
import { screenDomGlobal } from "twd-js";
const modal = screenDomGlobal.getByRole("dialog");
```
