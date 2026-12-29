# TWD + TanStack: a mini tutorial

A small todo app built with [TanStack Router](https://tanstack.com/router), [Query](https://tanstack.com/query) and [Form](https://tanstack.com/form) on React, and tested with [TWD (Test While Developing)](https://twd.dev/). Use it to see what TWD gives you, one step at a time.

![TWD sidebar running in-browser tests in a TanStack Router app: a test sorts, pages and filters a todo table while the search params change, and then all the tests run](docs/twd-sidebar.gif)

Those are real tests, clicking through the real app in the browser. No backend is running: TWD mocks every request.

| Step | What you get |
|---|---|
| [1. Watch tests in the browser](#1-watch-tests-in-the-browser) | A sidebar next to your app that runs tests while you code |
| [2. Read a test](#2-read-a-test) | Mock the API, use the page, check the result |
| [3. Testing a TanStack app](#3-testing-a-tanstack-app) | The Query cache between tests, loaders and coverage |
| [4. Run them headlessly](#4-run-them-headlessly) | The same tests in the terminal, ready for CI |
| [5. Contract testing](#5-contract-testing) | Mocks that cannot drift from your OpenAPI spec |
| [6. Code coverage](#6-code-coverage) | Which lines your tests never reach |
| [7. Video of a test](#7-video-of-a-test) | A clip for whoever reviews your pull request |
| [8. All of it in CI](#8-all-of-it-in-ci) | Two short GitHub Actions workflows |

## Start

```sh
npm install
npm run dev
```

Open <http://localhost:3000>. The TWD sidebar is on the left.

You don't need an API to run the tests. To use the app by hand, run `npm run serve:dev` instead: it also starts a JSON Server on port 3001.

## 1. Watch tests in the browser

In the sidebar:

- Press **Run All**, or the play button next to one test.
- Set **Speed** to 300 or 600 ms to follow each step.
- Click through the log of a test to see every query, event and assertion.

Now edit [`src/twd-tests/todoTable.twd.test.ts`](src/twd-tests/todoTable.twd.test.ts) and save. The page reloads with your change, ready to run again.

All it takes is one plugin in [`vite.config.ts`](vite.config.ts), and it only runs in the dev server:

```ts
twd({
  testFilePattern: '/**/*.twd.test.{ts,tsx}',
  open: true,
  position: 'left',
  search: true, // filter box
  pace: true, // speed selector
}),
```

## 2. Read a test

Most tests have three parts: mock, act and check. This is a shorter version of one in `todoList.twd.test.ts`:

```ts
it("should delete a todo", async () => {
  // 1. Mock the API, always before the visit
  await twd.mockRequest("getTodoList", {
    method: "GET",
    url: "/api/todos",
    response: todoListMock,
    status: 200,
  });
  await twd.mockRequest("deleteTodo", {
    method: "DELETE",
    url: "/api/todos/1",
    response: null,
    status: 204,
  });

  // 2. Use the page as a person would
  await twd.visit("/todos");
  const deleteButtons = await screenDom.findAllByRole("button", { name: "Delete" });
  await userEvent.click(deleteButtons[0]);

  // 3. Check what happened
  await twd.waitForRequest("deleteTodo");
});
```

The queries come from [Testing Library](https://testing-library.com/docs/queries/about/), so they find elements by role, label or text.

There is no render call, no memory router and no `QueryClientProvider` in the test. It uses the real router and the real query client, because it runs inside the app.

More: [writing tests](https://twd.dev/writing-tests) and [API mocking](https://twd.dev/api-mocking).

## 3. Testing a TanStack app

**Clear the Query cache before each test.** `twd.visit` navigates inside the app, without a page reload, so the cache of one test is still there in the next. The client lives in its own module, [`src/query-client.ts`](src/query-client.ts), and the tests import the same one the app uses:

```ts
import { queryClient } from "#/query-client";

beforeEach(() => {
  twd.clearRequestMockRules();
  queryClient.clear();
});
```

Remove `queryClient.clear()` from `todoList.twd.test.ts` and run all the tests. The page shows the todos of the previous test, the loader sends no request, and two of them fail:

```
× Todo List Page > should create a todo
  mock rules  0/2 triggered — 2 never requested
              ✗ getTodoList
              ✗ createTodo
```

It looks like a network problem, but it is a state problem.

**The router needs no reset.** When a test visits the route that is already open, `twd.visit` goes through an unknown route first. The page mounts again, with an empty form and the counter at 0.

**Mock the next list before a mutation.** After a create or a delete, the page calls `invalidateQueries` and loads the list again. Mock `GET /api/todos` with the new list before the click, and find the result with `findBy*`, which waits for it.

**Loader errors show up at once.** The loader calls `ensureQueryData`, which does not retry, so a mocked 500 goes straight to the `errorComponent` of the route. A test covers that page and its "Try again" button.

**Test the search params as a user sees them.** The Table page keeps its sorting, filter, search and page in typed search params ([`src/todo-table/search.ts`](src/todo-table/search.ts)). A test can open any view with `twd.visit`, including a URL that somebody edited by hand:

```ts
await twd.visit("/table?status=open&dir=desc&sort=nonsense&page=99");
await screenDom.findByText("Page 1 of 1 · 5 todos");
```

**Give the mock a delay to see an optimistic update.** The table marks a todo as done before the server answers, and undoes it if the request fails. With a `delay`, the test can check both moments:

```ts
await twd.mockRequest("updateTodo", {
  method: "PATCH",
  url: "/api/todos/4",
  response: null,
  status: 500,
  delay: 2500,
});
await twd.visit("/table");
const checkbox = await screenDom.findByRole("checkbox", { name: "Complete Order the food" });
await userEvent.click(checkbox);

// Before the answer: the change is already there
await screenDom.findByText("Saving…");
twd.should(checkbox, "be.checked");

// After the error: the change is undone
await screenDom.findByRole("alert", {}, { timeout: 5000 });
twd.should(checkbox, "not.be.checked");
```

## 4. Run them headlessly

```sh
npm run test:ci
```

[`twd-cli`](https://twd.dev/ci-execution) starts the dev server, runs the tests in headless Chrome and stops the server. It writes a report to `.twd/report/index.html`.

Some useful options:

```sh
# Only the tests whose name matches
npx twd-cli run --test "in the URL"

# Look for flaky tests: slow down the CPU and repeat
npx twd-cli run --cpu-throttle 6 --repeat 5
```

Lint the tests in seconds, without a browser:

```sh
npm run lint:twd
```

## 5. Contract testing

A mock can be wrong and the test still passes. To avoid that, `twd-cli` checks every mock against [`contracts/todos-3.0.json`](contracts/todos-3.0.json), the OpenAPI spec of the API.

Try it. In [`src/twd-tests/mocks/todoList.json`](src/twd-tests/mocks/todoList.json), add a field to the first todo that the API does not have:

```diff
  "id": "1",
+ "rocket": true,
  "title": "Learn TWD",
```

Run `npm run test:ci` again. The tests still pass, but the run now fails:

```
MOCK ✗ GET /todos (200) — mock "getTodoList" — in "Todo List Page > should display the todo list"
  → response[0].rocket: unexpected property "rocket"
```

The setup is in [`twd.config.json`](twd.config.json):

```json
"contracts": [
  {
    "source": "./contracts/todos-3.0.json",
    "baseUrl": "/api",
    "mode": "error",
    "strict": true
  }
]
```

You will also see warnings (⚠) for responses the spec does not describe, such as a 500 or a 204 with no content. They don't fail the run.

More: [contract testing](https://twd.dev/contract-testing).

## 6. Code coverage

`npm run test:ci` also collects coverage. Print it, or open it as a page:

```sh
npm run collect:coverage:text
npm run collect:coverage:html   # then open coverage/index.html
```

If `npm run dev` is still running, stop it first. `twd-cli` would use that server, which has no coverage turned on.

Look at the uncovered lines rather than the total. In `src/api/todos.ts` they show that no test covers a delete that fails: a good first one to write yourself.

TanStack changes the code of the dev server in two ways that distort the report: the router plugin splits each route component into another module, and the devtools add their own code to the entry files. [`vite.config.ts`](vite.config.ts) turns both off when `CI=true`. Before that, the report said 25%, and the component of the Todos page was not in it.

More: [coverage](https://twd.dev/coverage).

## 7. Video of a test

```sh
npx twd-cli run --record --test "in the URL"
```

This needs [ffmpeg](https://ffmpeg.org/) 8 or later. You get one clip per test in `.twd/report/recordings/`, without the sidebar:

![Recording of a TWD test on the TanStack table: the todos are sorted by title, the second page opens, the Done filter is applied and the URL follows each step](docs/todo-table.gif)

In a pull request, add the `record` label. The recording workflow then records the tests the branch added and comments a link to the videos. See it in [#2](https://github.com/BRIKEV/twd-tanstack-example/pull/2), which adds a sortable todo table.

The size and speed of the clips are under `record` in `twd.config.json`.

More: [recording](https://twd.dev/recording).

## 8. All of it in CI

| Workflow | When it runs | What it does |
|---|---|---|
| [`ci.yml`](.github/workflows/ci.yml) | Pushes and pull requests to `main` | Lints and runs the tests, comments the contract report on the pull request and prints the coverage |
| [`twd-record.yml`](.github/workflows/twd-record.yml) | A pull request gets the `record` label | Records the tests the branch added and comments a link to the videos |

## Where each TanStack library is

| Library | Files | What it does here |
|---|---|---|
| Router | `src/routes/`, `src/todo-table/search.ts` | File routes, a loader for the todos, typed search params, and pages for loading, errors and unknown URLs |
| Query | `src/api/queries.ts`, `src/todo-table/use-toggle-todo.ts` | The same `queryOptions` for the loader and the pages, mutations that refresh the list, and an optimistic update |
| Form | `src/routes/todos.tsx` | Validation for each field, and the state of the submit button |

## Project structure

```
contracts/               # OpenAPI spec the mocks are checked against
src/
├── api/                 # API client and query options
├── components/          # Loading and error pages of the todo routes
├── routes/              # File routes: root layout, Home, Todos and Table
├── todo-table/          # Search params, rows and optimistic update of the table
├── query-client.ts      # The QueryClient, shared by the app and the tests
├── router.tsx           # Creates the router, with the QueryClient in its context
├── styles.css           # Tailwind theme and shared styles
└── twd-tests/           # TWD tests and their mocks
twd.config.json          # twd-cli: dev server, contracts, coverage and recording
```

## Other commands

| Command | What it does |
|---|---|
| `npm run build` | Builds for production, without TWD or its service worker |
| `npm run preview` | Serves the production build |
| `npm run type-check` | Type-checks the project |
| `npm run serve` | Starts only the JSON Server |

## Learn more

- [TWD documentation](https://twd.dev/)
- [TanStack documentation](https://tanstack.com/)
- The same idea in other frameworks: [React Router](https://github.com/BRIKEV/twd-react-router), [Vue](https://github.com/BRIKEV/twd-vue-example), [Solid](https://github.com/BRIKEV/twd-solid-example) and [VanJS](https://github.com/BRIKEV/twd-vanjs-example)
