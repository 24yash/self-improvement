import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Tracker } from "../app/components/tracker";

describe("Tracker", () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it("navigates between exact curriculum days", async () => {
    const user = userEvent.setup();
    render(<Tracker storage={localStorage} />);
    expect(screen.getByRole("heading", { name: /model without assistance/i })).toBeInTheDocument();
    await user.click(within(screen.getByLabelText("30 day navigator")).getByRole("button", { name: /open day 7/i }));
    expect(screen.getByRole("heading", { name: /system-design operating method/i })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("self-improvement-progress-v1") ?? "{}").selectedDay).toBe(7);
  });

  it("marks completion only after every required task", async () => {
    const user = userEvent.setup();
    render(<Tracker storage={localStorage} />);
    const tasks = screen.getAllByRole("checkbox", { name: /task:/i });
    await user.click(tasks[0]);
    expect(screen.getByText("In progress")).toBeInTheDocument();
    await user.click(tasks[1]);
    expect(screen.getByText("Complete")).toBeInTheDocument();
  });

  it("restores notes from browser storage", async () => {
    const user = userEvent.setup();
    const first = render(<Tracker storage={localStorage} />);
    await user.type(screen.getByLabelText("Daily notes"), "Paused on compact constructors.");
    first.unmount();
    render(<Tracker storage={localStorage} />);
    expect(screen.getByLabelText("Daily notes")).toHaveValue("Paused on compact constructors.");
  });

  it("loads machine progress and reports dual persistence", async () => {
    render(
      <Tracker
        storage={localStorage}
        systemMemory={{
          load: async () => ({ schemaVersion: 1, selectedDay: 7, days: {} }),
          save: async () => undefined,
        }}
      />,
    );

    expect(await screen.findByRole("heading", { name: /system-design operating method/i })).toBeInTheDocument();
    expect(screen.getByText("This Mac + browser")).toBeInTheDocument();
  });
});
