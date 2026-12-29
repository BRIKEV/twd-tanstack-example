import { twd, expect, userEvent, screenDom } from "twd-js";
import { describe, it, beforeEach, afterEach } from "twd-js/runner";
import { queryClient } from "#/query-client";
import todoListMock from "./mocks/todoList.json";

const [learnTwd, buildApp] = todoListMock;

const mockTodoList = (response: typeof todoListMock) =>
  twd.mockRequest("getTodoList", {
    method: "GET",
    url: "/api/todos",
    response,
    status: 200,
  });

describe("Todo List Page", () => {
  beforeEach(() => {
    twd.clearRequestMockRules();
    queryClient.clear();
  });

  afterEach(() => {
    twd.clearRequestMockRules();
  });

  it("should display the todo list", async () => {
    await mockTodoList(todoListMock);
    await twd.visit("/todos");
    await twd.waitForRequest("getTodoList");

    twd.should(await screenDom.findByRole("heading", { name: "Learn TWD" }), "be.visible");
    twd.should(await screenDom.findByRole("heading", { name: "Build Todo App" }), "be.visible");
    twd.should(await screenDom.findByText(learnTwd.description), "be.visible");
    twd.should(await screenDom.findByText(buildApp.description), "be.visible");
    twd.should(await screenDom.findByText("Date: 2024-12-20"), "be.visible");
    twd.should(await screenDom.findByText("Date: 2024-12-25"), "be.visible");
  });

  it("should create a todo", async () => {
    const newTodo = {
      title: "Test Todo",
      description: "Test Description",
      date: "2024-12-20",
    };
    await mockTodoList([]);
    await twd.mockRequest("createTodo", {
      method: "POST",
      url: "/api/todos",
      response: { id: "3", ...newTodo },
      status: 200,
    });
    await twd.visit("/todos");
    twd.should(await screenDom.findByText("No todos yet. Create the first one!"), "be.visible");

    // The page loads the list again after creating: mock the new list first.
    await mockTodoList([{ id: "3", ...newTodo }]);
    const titleInput = await screenDom.findByLabelText("Title");
    await userEvent.type(titleInput, newTodo.title);
    await userEvent.type(await screenDom.findByLabelText("Description"), newTodo.description);
    await userEvent.type(await screenDom.findByLabelText("Date"), newTodo.date);
    await userEvent.click(await screenDom.findByRole("button", { name: "Create Todo" }));

    const rule = await twd.waitForRequest("createTodo");
    expect(rule.request).to.deep.equal(newTodo);
    twd.should(await screenDom.findByRole("heading", { name: "Test Todo" }), "be.visible");
    twd.should(titleInput, "have.value", "");
  });

  it("should ask for every field before creating a todo", async () => {
    await mockTodoList([]);
    await twd.visit("/todos");

    const submitButton = await screenDom.findByRole("button", { name: "Create Todo" });
    await userEvent.click(submitButton);

    twd.should(await screenDom.findByText("Title is required"), "be.visible");
    twd.should(await screenDom.findByText("Description is required"), "be.visible");
    twd.should(await screenDom.findByText("Date is required"), "be.visible");
    twd.should(submitButton, "be.disabled");
  });

  it("should keep the form when creating a todo fails", async () => {
    await mockTodoList([]);
    await twd.mockRequest("createTodo", {
      method: "POST",
      url: "/api/todos",
      response: null,
      status: 500,
    });
    await twd.visit("/todos");

    const titleInput = await screenDom.findByLabelText("Title");
    await userEvent.type(titleInput, "Test Todo");
    await userEvent.type(await screenDom.findByLabelText("Description"), "Test Description");
    await userEvent.type(await screenDom.findByLabelText("Date"), "2024-12-20");
    await userEvent.click(await screenDom.findByRole("button", { name: "Create Todo" }));

    const alert = await screenDom.findByRole("alert");
    twd.should(alert, "have.text", "Could not create the todo. Try again.");
    twd.should(titleInput, "have.value", "Test Todo");
  });

  it("should delete a todo", async () => {
    await mockTodoList(todoListMock);
    await twd.mockRequest("deleteTodo", {
      method: "DELETE",
      url: "/api/todos/1",
      response: null,
      status: 204,
    });
    await twd.visit("/todos");
    const [deleteLearnTwd] = await screenDom.findAllByRole("button", { name: "Delete" });

    // The page loads the list again after deleting: mock the new list first.
    await mockTodoList([buildApp]);
    await userEvent.click(deleteLearnTwd);
    await twd.waitForRequest("deleteTodo");

    await twd.waitFor(() => {
      expect(screenDom.queryByRole("heading", { name: "Learn TWD" })).to.equal(null);
    });
    twd.should(await screenDom.findByRole("heading", { name: "Build Todo App" }), "be.visible");
  });

  it("should explain when the list fails and load it on retry", async () => {
    await twd.mockRequest("getTodoList", {
      method: "GET",
      url: "/api/todos",
      response: null,
      status: 500,
    });
    await twd.visit("/todos");

    const alert = await screenDom.findByRole("alert");
    twd.should(alert, "contain.text", "Could not load the todos");

    await mockTodoList(todoListMock);
    await userEvent.click(await screenDom.findByRole("button", { name: "Try again" }));
    twd.should(await screenDom.findByRole("heading", { name: "Learn TWD" }), "be.visible");
  });
});
