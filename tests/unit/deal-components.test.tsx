/**
 * @vitest-environment jsdom
 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it } from "vitest";

import { DealCard } from "@/components/deals/deal-card";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { ExpiryLabel, VerifiedBadge } from "@/components/deals/deal-meta";
import { buildMockCatalog, findBusiness, listActiveDeals } from "@/lib/mock/catalog";
import { sq } from "@/lib/i18n/sq";

const today = "2026-12-15";
const deals = listActiveDeals(buildMockCatalog(today), today);
const dealById = (id: string) => {
  const deal = deals.find((d) => d.id === id);
  if (!deal) throw new Error(`missing ${id}`);
  return deal;
};

beforeAll(() => {
  // jsdom has no <dialog> modal support.
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

describe("VerifiedBadge (FR-8)", () => {
  it("shows the green badge and date when recent", () => {
    render(<VerifiedBadge state="recent" lastVerifiedAt="2026-12-12T09:00:00Z" />);
    const badge = screen.getByText(sq.deal.verified);
    expect(badge.className).toContain("text-verified");
    expect(screen.getByText("12 dhjetor 2026")).toBeDefined();
  });

  it("shows neutral text and no green badge when stale", () => {
    const { container } = render(
      <VerifiedBadge state="stale" lastVerifiedAt="2026-09-01T09:00:00Z" />,
    );
    expect(screen.getByText(sq.deal.staleVerifiedOn("1 shtator 2026"))).toBeDefined();
    expect(screen.queryByText(sq.deal.verified)).toBeNull();
    expect(container.innerHTML).not.toContain("verified");
  });
});

describe("ExpiryLabel (FR-7)", () => {
  it("shows 'no expiry'", () => {
    render(<ExpiryLabel state="none" expiresAt={null} />);
    expect(screen.getByText(sq.deal.noExpiry)).toBeDefined();
  });

  it("shows the date and a warning when expiring soon", () => {
    render(<ExpiryLabel state="soon" expiresAt="2026-12-17" />);
    expect(screen.getByText(sq.deal.expiresSoon)).toBeDefined();
    expect(screen.getByText(sq.deal.expiresOn("17 dhjetor 2026"))).toBeDefined();
  });

  it("shows only the date when not soon", () => {
    render(<ExpiryLabel state="active" expiresAt="2027-03-01" />);
    expect(screen.queryByText(sq.deal.expiresSoon)).toBeNull();
    expect(screen.getByText(sq.deal.expiresOn("1 mars 2027"))).toBeDefined();
  });
});

describe("DealCard", () => {
  it("renders the business, discount, conditions and student-ID note", () => {
    render(<DealCard deal={dealById("deal-01")} />);
    const card = screen.getByRole("article");
    expect(within(card).getByRole("link", { name: "Kafe Fakulteti" }).getAttribute("href")).toBe(
      "/bizneset/kafe-fakulteti",
    );
    expect(within(card).getByLabelText(sq.deal.discountLabel("-20%"))).toBeDefined();
    expect(within(card).getByText("Vetëm për konsumim në lokal.")).toBeDefined();
    expect(within(card).getByText(sq.deal.requiresStudentId)).toBeDefined();
  });

  it("hides the business header on the business page", () => {
    render(<DealCard deal={dealById("deal-02")} showBusiness={false} headingLevel="h3" />);
    expect(
      screen.getByRole("heading", { level: 3, name: "Kafe + kroasan për 1,80 €" }),
    ).toBeDefined();
    expect(screen.queryByRole("link", { name: "Kafe Fakulteti" })).toBeNull();
  });

  it("omits the student-ID note when not required", () => {
    render(<DealCard deal={dealById("deal-14")} />);
    expect(screen.queryByText(sq.deal.requiresStudentId)).toBeNull();
  });

  it("opens the report dialog with all reasons and a disabled submit (preview)", async () => {
    const user = userEvent.setup();
    render(<DealCard deal={dealById("deal-03")} />);
    await user.click(screen.getByRole("button", { name: sq.deal.report }));
    const dialog = screen.getByRole("dialog", { name: sq.report.title });
    for (const reason of Object.values(sq.report.reasons)) {
      expect(within(dialog).getByRole("radio", { name: reason })).toBeDefined();
    }
    expect(
      within(dialog).getByRole("button", { name: sq.report.submitButton }).hasAttribute("disabled"),
    ).toBe(true);
  });
});

describe("business view", () => {
  it("shows only active deals for a business", () => {
    const business = findBusiness(buildMockCatalog(today), "libraria-faqja", today);
    expect(business?.deals.map((d) => d.id)).toEqual(["deal-08"]);
  });
});

describe("ImagePlaceholder (§9)", () => {
  it("is decorative and keeps the requested aspect ratio", () => {
    const { getAllByTestId } = render(
      <>
        <ImagePlaceholder icon="coffee" ratio="16:9" />
        <ImagePlaceholder icon="book" ratio="4:3" />
      </>,
    );
    const [cover, card] = getAllByTestId("image-placeholder");
    expect(cover?.getAttribute("aria-hidden")).toBe("true");
    expect(cover?.className).toContain("aspect-video");
    expect(card?.className).toContain("aspect-[4/3]");
  });
});
