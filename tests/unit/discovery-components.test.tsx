/**
 * @vitest-environment jsdom
 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CategoryChips } from "@/components/search/category-chips";
import { SearchBar } from "@/components/search/search-bar";
import { MapExplorer } from "@/components/map/map-explorer";
import { MainNav } from "@/components/layout/main-nav";
import { buildMockCatalog, listMapBusinesses } from "@/lib/mock/catalog";
import { sq } from "@/lib/i18n/sq";

vi.mock("next/navigation", () => ({ usePathname: () => "/ofertat" }));

const today = "2026-12-15";
const catalog = buildMockCatalog(today);

describe("SearchBar (FR-3)", () => {
  it("submits a GET form to /ofertat and keeps the category", () => {
    const { container } = render(<SearchBar defaultQuery="kafe" categorySlug="kafene" />);
    const form = screen.getByRole("search");
    expect(form.getAttribute("action")).toBe("/ofertat");
    expect(form.getAttribute("method")).toBe("get");
    expect((screen.getByLabelText(sq.search.label) as HTMLInputElement).value).toBe("kafe");
    expect(
      container.querySelector('input[type="hidden"][name="kategoria"]')?.getAttribute("value"),
    ).toBe("kafene");
  });
});

describe("CategoryChips (FR-4)", () => {
  it("links every category, preserves the query and marks the active one", () => {
    render(
      <CategoryChips
        categories={catalog.categories}
        activeSlug="kafene"
        pathname="/ofertat"
        query="çaj"
      />,
    );
    const nav = screen.getByRole("navigation", { name: sq.categories.filterLabel });
    const links = within(nav).getAllByRole("link");
    expect(links).toHaveLength(catalog.categories.length + 1);
    const active = within(nav).getByRole("link", { name: "Kafene" });
    expect(active.getAttribute("aria-current")).toBe("page");
    expect(active.getAttribute("href")).toBe("/ofertat?q=%C3%A7aj&kategoria=kafene");
    expect(within(nav).getByRole("link", { name: sq.categories.all }).getAttribute("href")).toBe(
      "/ofertat?q=%C3%A7aj",
    );
  });
});

describe("MapExplorer (FR-1/FR-2)", () => {
  const businesses = listMapBusinesses(catalog, today);

  it("falls back to a notice without a tile provider; the list stays complete", async () => {
    const user = userEvent.setup();
    render(<MapExplorer businesses={businesses} tiles={null} />);
    expect(screen.getByText(sq.map.unavailable)).toBeDefined();

    const listToggle = screen.getByRole("button", { name: sq.map.showList });
    expect(listToggle.getAttribute("aria-pressed")).toBe("false");
    await user.click(listToggle);
    expect(listToggle.getAttribute("aria-pressed")).toBe("true");

    const list = screen.getByRole("region", { name: sq.map.listLabel });
    expect(
      within(list)
        .getAllByRole("listitem")
        .filter((li) => li.parentElement?.parentElement === list),
    ).toHaveLength(businesses.length);
  });

  it("shows a preview card when a business is chosen from the list", async () => {
    const user = userEvent.setup();
    render(<MapExplorer businesses={businesses} tiles={null} />);
    const [first] = screen.getAllByRole("button", { name: sq.map.showOnMap });
    if (!first) throw new Error("no business buttons");
    await user.click(first);
    const close = screen.getByRole("button", { name: sq.map.closePreview });
    expect(close).toBeDefined();
    await user.click(close);
    expect(screen.queryByRole("button", { name: sq.map.closePreview })).toBeNull();
  });

  it("shows an empty state when no business matches", () => {
    render(<MapExplorer businesses={[]} tiles={null} />);
    expect(screen.getByText(sq.map.emptyTitle)).toBeDefined();
  });
});

describe("MainNav", () => {
  it("marks the current section and uses a native disclosure for the mobile menu", async () => {
    const user = userEvent.setup();
    const { container } = render(<MainNav />);
    const current = screen.getAllByRole("link", { name: sq.nav.deals });
    expect(current).toHaveLength(2); // desktop + mobile lists
    expect(current.every((link) => link.getAttribute("aria-current") === "page")).toBe(true);

    const details = container.querySelector("details");
    expect(details?.open).toBe(false);
    await user.click(screen.getByLabelText(sq.nav.menu));
    expect(details?.open).toBe(true);
  });
});
