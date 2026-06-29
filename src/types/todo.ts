/**
 * Domain models mirroring the .NET 8 Web API contracts.
 *
 * The API uses these shapes for TodoLists and their TodoItems. If your backend
 * names fields differently, this is the single place to adjust them.
 */

export interface TodoItem {
  id: number
  todoListId: number
  name: string
  isComplete: boolean
}

export interface  TodoList {
  id: number
  name: string
}

/** Payload for creating/updating a TodoList. */
export interface TodoListInput {
  name: string
}

/** Payload for creating/updating a TodoItem. */
export interface TodoItemInput {
  name: string
  isComplete: boolean
}
