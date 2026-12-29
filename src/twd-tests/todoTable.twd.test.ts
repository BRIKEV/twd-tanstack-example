import { twd, expect, userEvent, screenDom } from "twd-js";
import { describe, it, beforeEach, afterEach } from "twd-js/runner";
import { queryClient } from "#/query-client";
import eventTodos from "./mocks/eventTodos.json";

const orderTheFood = eventTodos[3];

const mockTodos = (response: typeof eventTodos) =>
  twd.mockRequest("getTodoList", {
    method: "GET",
    url: "/api/todos",
    response,
    status: 200,
  });

// Every row has its title as the row header.
const expectTitles = (titles: Array<string>) =>
  twd.waitFor(() => {
    const rows = screenDom.queryAllByRole("rowheader");
    expect(rows.map((row) => row.firstElementChild?.textContent)).to.deep.equal(titles);
  });

describe("Todo Table Page", () => {
  beforeEach(async () => {
    twd.clearRequestMockRules();
    queryClient.clear();
    await mockTodos(eventTodos);
  });

  afterEach(() => {
    twd.clearRequestMockRules();
  });

  it("should keep the sorting, the filter and the page in the URL", async () => {
    await twd.visit("/table");
    const url = await screenDom.findByLabelText("Current URL");
    twd.should(url, "have.text", "/table");
    await expectTitles([
      "Book the venue",
      "Invite the speakers",
      "Publish the agenda",
      "Order the food",
      "Print the badges",
    ]);

    await userEvent.click(await screenDom.findByRole("button", { name: "Title" }));
    await expectTitles([
      "Book the venue",
      "Invite the speakers",
      "Order the food",
      "Print the badges",
      "Publish the agenda",
    ]);
    twd.should(
      await screenDom.findByRole("columnheader", { name: "Title" }),
      "have.attr",
      "aria-sort",
      "ascending",
    );

    await userEvent.click(await screenDom.findByRole("button", { name: "Next" }));
    await expectTitles(["Send the reminder", "Share the slides", "Test the projector"]);
    twd.should(url, "have.text", "/table?sort=title&page=2");

    // Another filter starts again on the first page.
    await userEvent.click(await screenDom.findByRole("link", { name: "Done 3" }));
    await expectTitles(["Book the venue", "Invite the speakers", "Publish the agenda"]);
    twd.should(url, "have.text", "/table?sort=title&status=done");

    await userEvent.click(await screenDom.findByRole("button", { name: "Title" }));
    await expectTitles(["Publish the agenda", "Invite the speakers", "Book the venue"]);
    twd.should(url, "have.text", "/table?sort=title&status=done&dir=desc");

    // The back button brings the previous view.
    window.history.back();
    await expectTitles(["Book the venue", "Invite the speakers", "Publish the agenda"]);
    twd.should(url, "have.text", "/table?sort=title&status=done");
  });

  it("should open a shared link, search in it and clear the filters", async () => {
    await twd.visit("/table?status=open&dir=desc&sort=nonsense&page=99");
    await expectTitles([
      "Share the slides",
      "Test the projector",
      "Send the reminder",
      "Print the badges",
      "Order the food",
    ]);
    await screenDom.findByText("Page 1 of 1 · 5 todos");

    const searchBox = await screenDom.findByRole("searchbox", { name: "Search todos" });
    await userEvent.type(searchBox, "projector");
    await expectTitles(["Test the projector"]);

    await userEvent.type(searchBox, " screen");
    twd.should(await screenDom.findByText("No todos match this view."), "be.visible");

    await userEvent.click(await screenDom.findByRole("link", { name: "Clear filters" }));
    await screenDom.findByText("Page 1 of 2 · 8 todos");
    twd.should(searchBox, "have.value", "");
  });

  it("should complete a todo before the server answers", async () => {
    await twd.mockRequest("updateTodo", {
      method: "PATCH",
      url: "/api/todos/4",
      response: { ...orderTheFood, done: true },
      status: 200,
      delay: 2500,
    });
    await twd.visit("/table");
    const checkbox = await screenDom.findByRole("checkbox", { name: "Complete Order the food" });
    twd.should(checkbox, "not.be.checked");

    // The table loads the list again at the end: mock the new list first.
    await mockTodos(
      eventTodos.map((todo) => (todo.id === orderTheFood.id ? { ...todo, done: true } : todo)),
    );
    await userEvent.click(checkbox);

    // The server has not answered yet, and the change is already there.
    await screenDom.findByText("Saving…");
    twd.should(checkbox, "be.checked");
    await screenDom.findByRole("link", { name: "Done 4" });

    const rule = await twd.waitForRequest("updateTodo");
    expect(rule.request).to.deep.equal({ done: true });
    await twd.waitFor(() => expect(screenDom.queryByText("Saving…")).to.equal(null), {
      timeout: 5000,
    });
    twd.should(checkbox, "be.checked");
  });

  it("should undo the change and explain it when the server fails", async () => {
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

    await screenDom.findByText("Saving…");
    twd.should(checkbox, "be.checked");
    await screenDom.findByRole("link", { name: "Done 4" });

    const alert = await screenDom.findByRole("alert", {}, { timeout: 5000 });
    twd.should(alert, "have.text", 'Could not update "Order the food". The change was undone.');
    twd.should(checkbox, "not.be.checked");
    await screenDom.findByRole("link", { name: "Done 3" });
    await twd.waitFor(() => expect(screenDom.queryByText("Saving…")).to.equal(null));
  });
});
