import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../i18n";
import { SavedPalettesPanel } from "./SavedPalettesPanel";

describe("SavedPalettesPanel", () => {
  it("shows empty state", () => {
    render(
      <I18nProvider>
        <SavedPalettesPanel palettes={[]} onLoad={vi.fn()} onDelete={vi.fn()} />
      </I18nProvider>,
    );
    expect(
      screen.getByText(/Nothing here yet|Пока пусто/i),
    ).toBeInTheDocument();
  });

  it("calls load and delete handlers", async () => {
    const user = userEvent.setup();
    const onLoad = vi.fn();
    const onDelete = vi.fn();
    render(
      <I18nProvider>
        <SavedPalettesPanel
          palettes={[
            {
              id: "p1",
              colors: ["#112233", "#445566"],
              harmony: "analogous",
              base: { h: 210, s: 50, l: 50 },
              createdAt: 1,
            },
          ]}
          onLoad={onLoad}
          onDelete={onDelete}
        />
      </I18nProvider>,
    );

    await user.click(
      screen.getByRole("button", { name: /Load palette|Загрузить палитру/i }),
    );
    expect(onLoad).toHaveBeenCalledTimes(1);

    await user.click(
      screen.getByRole("button", { name: /Delete palette|Удалить палитру/i }),
    );
    expect(onDelete).toHaveBeenCalledWith("p1");
  });
});
