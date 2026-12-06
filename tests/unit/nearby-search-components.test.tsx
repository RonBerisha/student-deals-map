/**
 * @vitest-environment jsdom
 */
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnchorHTMLAttributes } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NearbyDealGrid } from "@/components/deals/nearby-deal-grid";
import { DealCard } from "@/components/deals/deal-card";
import { LiveSearchBox, SEARCH_DEBOUNCE_MS } from "@/components/search/live-search-box";
import { NearbyStatus } from "@/components/search/nearby-status";
import { NearbyToggle } from "@/components/search/nearby-toggle";
import { PRISHTINA_CENTER } from "@/lib/geo";
import { requestLocation, resetLocationForTests } from "@/lib/geo/location";
import { buildMockCatalog, listActiveDeals } from "@/lib/mock/catalog";
import { sq } from "@/lib/i18n/sq";

const replace = vi.fn();
let search = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/ofertat",
  useSearchParams: () => search,
}));

// next/link needs the App Router at click time; a plain anchor is enough here.
vi.mock("next/link", () => ({
  // Only the attributes these components use; `scroll` is a next/link prop, not an attribute.
  default: (props: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a
      href={props.href}
      className={props.className}
      aria-current={props["aria-current"]}
      onClick={props.onClick}
    >
      {props.children}
    </a>
  ),
}));

const today = "2026-12-15";
const deals = listActiveDeals(buildMockCatalog(today), today);

function stubGeolocation(
  getCurrentPosition: (ok: PositionCallback, fail: PositionErrorCallback) => void,
) {
  const spy = vi.fn(getCurrentPosition);
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { getCurrentPosition: spy },
  });
  return spy;
}

const allowAt = (latitude: number, longitude: number) =>
  stubGeolocation((ok) => ok({ coords: { latitude, longitude } } as GeolocationPosition));

const deny = () =>
  stubGeolocation((_, fail) => fail({ code: 1, PERMISSION_DENIED: 1 } as GeolocationPositionError));

beforeEach(() => {
  search = new URLSearchParams();
  replace.mockClear();
});

afterEach(() => {
  act(() => resetLocationForTests());
});

describe("LiveSearchBox (FR-3)", () => {
  it("updates the URL after a pause, keeping category and nearby mode", async () => {
    search = new URLSearchParams("kategoria=kafene&afer=1&faqe=3");
    const user = userEvent.setup();
    render(<LiveSearchBox />);
    await user.type(screen.getByLabelText(sq.search.label), "kafe");
    expect(replace).not.toHaveBeenCalled();
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1), {
      timeout: SEARCH_DEBOUNCE_MS * 4,
    });
    // One navigation for the whole word; the page resets to 1.
    expect(replace).toHaveBeenCalledWith("/ofertat?q=kafe&kategoria=kafene&afer=1", {
      scroll: false,
    });
  });

  it("searches at once on Enter and keeps a no-JS fallback form", async () => {
    search = new URLSearchParams("q=pica&kategoria=ushqim");
    const user = userEvent.setup();
    const { container } = render(<LiveSearchBox />);
    const input = screen.getByLabelText(sq.search.label) as HTMLInputElement;
    expect(input.value).toBe("pica");
    expect(screen.getByRole("search").getAttribute("action")).toBe("/ofertat");
    expect(
      container.querySelector('input[type="hidden"][name="kategoria"]')?.getAttribute("value"),
    ).toBe("ushqim");

    await user.clear(input);
    await user.type(input, "byrek{Enter}");
    expect(replace).toHaveBeenCalledWith("/ofertat?q=byrek&kategoria=ushqim", { scroll: false });
  });

  it("does not navigate when the query did not change", async () => {
    search = new URLSearchParams("q=kafe");
    const user = userEvent.setup();
    render(<LiveSearchBox />);
    await user.type(screen.getByLabelText(sq.search.label), " {Enter}");
    expect(replace).not.toHaveBeenCalled();
  });
});

describe("NearbyToggle (FR-5)", () => {
  it("links to nearby mode, keeps filters and asks for the position on the click", () => {
    const spy = allowAt(42.66, 21.16);
    render(<NearbyToggle pathname="/harta" query="kafe" kategoria="kafene" active={false} />);
    const link = screen.getByRole("link", { name: sq.nearby.toggle });
    expect(link.getAttribute("href")).toBe("/harta?q=kafe&kategoria=kafene&afer=1");
    expect(link.getAttribute("aria-current")).toBeNull();
    expect(spy).not.toHaveBeenCalled(); // never on render
    fireEvent.click(link);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("turns nearby mode off without asking again", () => {
    const spy = allowAt(42.66, 21.16);
    render(<NearbyToggle pathname="/ofertat" active />);
    const link = screen.getByRole("link", { name: sq.nearby.toggle });
    expect(link.getAttribute("href")).toBe("/ofertat");
    expect(link.getAttribute("aria-current")).toBe("true");
    fireEvent.click(link);
    expect(spy).not.toHaveBeenCalled();
  });
});

describe("NearbyStatus (FR-5)", () => {
  it("asks with a privacy note and requests the position from the button", async () => {
    const spy = allowAt(42.66, 21.16);
    const user = userEvent.setup();
    render(<NearbyStatus location={{ status: "idle" }} />);
    const status = screen.getByRole("status");
    expect(within(status).getByText(sq.nearby.privacy)).toBeDefined();
    await user.click(within(status).getByRole("button", { name: sq.nearby.useLocation }));
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it.each([
    [{ status: "locating" } as const, sq.nearby.locating],
    [{ status: "ready", point: PRISHTINA_CENTER } as const, sq.nearby.sortedFromYou],
    [{ status: "denied" } as const, sq.nearby.denied],
    [{ status: "unavailable" } as const, sq.nearby.unavailable],
  ])("explains the %o state", (location, text) => {
    render(<NearbyStatus location={location} />);
    expect(within(screen.getByRole("status")).getByText(text)).toBeDefined();
  });

  it("offers a retry when the position is unavailable", () => {
    render(<NearbyStatus location={{ status: "unavailable" }} />);
    expect(screen.getByRole("button", { name: sq.nearby.retry })).toBeDefined();
  });
});

describe("NearbyDealGrid (FR-5, ADR-025)", () => {
  const businessNames = () =>
    screen.getAllByRole("article").map((a) => within(a).getByRole("heading").textContent);

  it("keeps the server order until the position is known", () => {
    render(<NearbyDealGrid deals={deals} />);
    expect(businessNames()).toEqual(deals.map((d) => d.business.name));
    expect(screen.queryByText(/ larg$/)).toBeNull();
  });

  it("sorts by distance from the visitor with labels", () => {
    // Stand right at the business of the last deal: it must come first.
    const target = deals.at(-1);
    if (!target) throw new Error("no deals");
    allowAt(target.business.latitude, target.business.longitude);
    render(<NearbyDealGrid deals={deals} />);
    act(() => requestLocation());
    expect(businessNames()[0]).toBe(target.business.name);
    expect(screen.getAllByText(/ larg$/).length).toBe(deals.length);
    const firstLabel = within(screen.getAllByRole("article")[0] as HTMLElement).getByText(/ larg$/);
    expect(firstLabel.textContent).toBe("10 m larg");
  });

  it("falls back to the Prishtinë centre when location is denied", () => {
    deny();
    render(<NearbyDealGrid deals={deals} />);
    act(() => requestLocation());
    expect(screen.getByText(sq.nearby.denied)).toBeDefined();
    expect(screen.getAllByText(/ nga qendra$/).length).toBe(deals.length);
  });
});

describe("DealCard distance label", () => {
  it("shows the distance next to the neighbourhood only when given", () => {
    const deal = deals[0];
    if (!deal) throw new Error("no deals");
    const { rerender } = render(<DealCard deal={deal} />);
    expect(screen.queryByText(/larg$/)).toBeNull();
    rerender(<DealCard deal={deal} distanceLabel="350 m larg" />);
    expect(screen.getByText("350 m larg")).toBeDefined();
  });
});
