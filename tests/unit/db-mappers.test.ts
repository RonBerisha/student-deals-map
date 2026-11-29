import { describe, expect, it } from "vitest";

import {
  businessWithRelationsSchema,
  categoryIconSchema,
  nullableOpeningHoursSchema,
  searchDealRowSchema,
} from "@/lib/validation/catalog";
import { businessViewFromRow, dealViewFromSearchRow, groupDealsByBusiness } from "@/lib/db/mappers";

const today = "2026-12-15";

const searchRow = {
  deal_id: "d0000000-0000-4000-8000-000000000001",
  deal_title: "20% zbritje",
  deal_description: null,
  discount_type: "percentage",
  discount_value: 20,
  conditions: null,
  requires_student_id: true,
  schedule_note: null,
  starts_at: null,
  expires_at: "2026-12-18",
  last_verified_at: "2026-12-10T09:00:00+00:00",
  deal_sort_order: 0,
  business_id: "b0000000-0000-4000-8000-000000000001",
  business_slug: "kafe-fakulteti",
  business_name: "Kafe Fakulteti",
  business_description: null,
  address: "Rruga Agim Ramadani 12",
  neighborhood: "Qendër",
  city: "Prishtinë",
  latitude: 42.6581,
  longitude: 21.1622,
  phone: null,
  email: null,
  website_url: null,
  instagram_handle: null,
  opening_hours: { mon: [["07:30", "22:00"]] },
  category_id: "c0000000-0000-4000-8000-000000000001",
  category_slug: "kafene",
  category_name: "Kafene",
  category_description: null,
  category_icon: "coffee",
  category_sort_order: 2,
};

describe("catalog row validation", () => {
  it("accepts nullable function columns (generated types cannot express them)", () => {
    expect(searchDealRowSchema.parse(searchRow).deal_description).toBeNull();
  });

  it("degrades malformed opening hours to null instead of failing the page", () => {
    expect(nullableOpeningHoursSchema.parse({ mon: [["25:00", "22:00"]] })).toBeNull();
    expect(nullableOpeningHoursSchema.parse("Mon-Fri 9-5")).toBeNull();
    expect(nullableOpeningHoursSchema.parse({ sat: [["10:00", "16:00"]] })).toEqual({
      sat: [["10:00", "16:00"]],
    });
  });

  it("falls back for unknown icon keys", () => {
    expect(categoryIconSchema.parse("unknown-icon")).toBe("book");
    expect(categoryIconSchema.parse("coffee")).toBe("coffee");
  });

  it("rejects structurally invalid rows", () => {
    expect(() => searchDealRowSchema.parse({ ...searchRow, deal_id: "not-a-uuid" })).toThrow();
    expect(() => searchDealRowSchema.parse({ ...searchRow, discount_type: "bogus" })).toThrow();
  });
});

describe("row mapping", () => {
  it("maps a search row to a deal view with derived states", () => {
    const deal = dealViewFromSearchRow(searchDealRowSchema.parse(searchRow), today);
    expect(deal.business.slug).toBe("kafe-fakulteti");
    expect(deal.category.icon).toBe("coffee");
    expect(deal.verification).toBe("recent");
    expect(deal.expiry).toBe("soon");
    expect(deal.business.openingHours).toEqual({ mon: [["07:30", "22:00"]] });
  });

  it("maps a business with relations and sorts its deals", () => {
    const row = businessWithRelationsSchema.parse({
      id: "b0000000-0000-4000-8000-000000000001",
      category_id: "c0000000-0000-4000-8000-000000000001",
      slug: "kafe-fakulteti",
      name: "Kafe Fakulteti",
      description: null,
      address: "Rruga 1",
      neighborhood: null,
      city: "Prishtinë",
      latitude: 42.66,
      longitude: 21.16,
      phone: null,
      email: null,
      website_url: null,
      instagram_handle: null,
      opening_hours: null,
      category: {
        id: "c0000000-0000-4000-8000-000000000001",
        slug: "kafene",
        name: "Kafene",
        description: null,
        icon: "coffee",
        sort_order: 2,
      },
      deals: [
        {
          id: "d0000000-0000-4000-8000-000000000002",
          business_id: "b0000000-0000-4000-8000-000000000001",
          title: "B",
          description: null,
          discount_type: "free_item",
          discount_value: null,
          conditions: null,
          requires_student_id: true,
          schedule_note: null,
          starts_at: null,
          expires_at: null,
          last_verified_at: "2026-09-01T09:00:00Z",
          sort_order: 2,
        },
        {
          id: "d0000000-0000-4000-8000-000000000001",
          business_id: "b0000000-0000-4000-8000-000000000001",
          title: "A",
          description: null,
          discount_type: "free_item",
          discount_value: null,
          conditions: null,
          requires_student_id: true,
          schedule_note: null,
          starts_at: null,
          expires_at: null,
          last_verified_at: "2026-12-10T09:00:00Z",
          sort_order: 1,
        },
      ],
    });
    const business = businessViewFromRow(row, today);
    expect(business?.deals.map((d) => d.title)).toEqual(["A", "B"]);
    expect(business?.deals.map((d) => d.verification)).toEqual(["recent", "stale"]);
    expect(businessViewFromRow({ ...row, category: null }, today)).toBeNull();
  });

  it("groups deals by business for the map", () => {
    const a = dealViewFromSearchRow(searchDealRowSchema.parse(searchRow), today);
    const b = dealViewFromSearchRow(
      searchDealRowSchema.parse({ ...searchRow, deal_id: "d0000000-0000-4000-8000-000000000009" }),
      today,
    );
    const grouped = groupDealsByBusiness([a, b]);
    expect(grouped).toHaveLength(1);
    expect(grouped[0]?.deals).toHaveLength(2);
  });
});
