import { twd, userEvent, screenDom } from "twd-js";
import { describe, it, beforeEach } from "twd-js/runner";
import { queryClient } from "#/query-client";
import todoListMock from "./mocks/todoList.json";

describe("Hello World Page", () => {
  beforeEach(() => {
    twd.clearRequestMockRules();
    queryClient.clear();
  });

  it("should display the welcome title and counter button", async () => {
    await twd.visit("/");

    const title = await screenDom.findByRole("heading", { name: "Welcome to TWD" });
    twd.should(title, "be.visible");

    const counterButton = await screenDom.findByRole("button", { name: "Count is 0" });
    await userEvent.click(counterButton);
    twd.should(counterButton, "have.text", "Count is 1");
    await userEvent.click(counterButton);
    twd.should(counterButton, "have.text", "Count is 2");
    await userEvent.click(counterButton);
    twd.should(counterButton, "have.text", "Count is 3");
  });

  it("should open the todos from the navigation", async () => {
    await twd.mockRequest("getTodoList", {
      method: "GET",
      url: "/api/todos",
      response: todoListMock,
      status: 200,
    });
    await twd.visit("/");
    await userEvent.click(await screenDom.findByRole("link", { name: "Todos" }));

    twd.should(await screenDom.findByRole("heading", { name: "Todos" }), "be.visible");
    twd.should(await screenDom.findByRole("heading", { name: "Learn TWD" }), "be.visible");
    await twd.url().should("contain.url", "/todos");
  });

  it("should lead back home from an unknown page", async () => {
    await twd.visit("/nowhere");
    twd.should(await screenDom.findByRole("heading", { name: "Page not found" }), "be.visible");

    await userEvent.click(await screenDom.findByRole("link", { name: "Take me home" }));
    twd.should(await screenDom.findByRole("heading", { name: "Welcome to TWD" }), "be.visible");
  });
});
