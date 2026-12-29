import { useState } from 'react'
import {
  useIsMutating,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { todosQueryOptions } from '#/api/queries'
import { updateTodo } from '#/api/todos'
import type { Todo } from '#/api/todos'

const mutationKey = ['toggle-todo']

/** Shows the change before the server answers, and undoes it if it fails. */
export function useToggleTodo() {
  const queryClient = useQueryClient()
  const [failed, setFailed] = useState<Todo | null>(null)
  const saving = useIsMutating({ mutationKey }) > 0

  const setDone = (id: string, done: boolean) =>
    queryClient.setQueryData(todosQueryOptions.queryKey, (todos) =>
      todos?.map((todo) => (todo.id === id ? { ...todo, done } : todo)),
    )

  const { mutate } = useMutation({
    mutationKey,
    mutationFn: (todo: Todo) => updateTodo(todo.id, { done: !todo.done }),
    onMutate: async (todo) => {
      setFailed(null)
      // A list that is already on its way would overwrite the change.
      await queryClient.cancelQueries({ queryKey: todosQueryOptions.queryKey })
      setDone(todo.id, !todo.done)
    },
    onError: (_error, todo) => {
      setDone(todo.id, Boolean(todo.done))
      setFailed(todo)
    },
    onSettled: () => {
      // With several changes at once, only the last one loads the list again.
      // It is not awaited: the change is already saved or undone at this point.
      if (queryClient.isMutating({ mutationKey }) === 1) {
        void queryClient.invalidateQueries({
          queryKey: todosQueryOptions.queryKey,
        })
      }
    },
  })

  return { toggle: mutate, saving, failed }
}
