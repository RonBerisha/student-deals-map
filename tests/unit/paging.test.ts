import { describe, expect, it, vi } from "vitest";

import { collectPages } from "@/lib/db/paging";

/** A fake paged source over `total` numbered rows. */
function source(total: number) {
  return vi.fn(async (skip: number, limit: number) =>
    Array.from({ length: Math.max(0, Math.min(limit, total - skip)) }, (_, i) => skip + i),
  );
}

describe("collectPages", () => {
  it("needs one call for a short result", async () => {
    const fetchPage = source(13);
    expect(await collectPages(fetchPage, 1000, 100)).toHaveLength(13);
    expect(fetchPage).toHaveBeenCalledTimes(1);
    expect(fetchPage).toHaveBeenCalledWith(0, 100);
  });

  it("walks full pages in order and stops at the first short one", async () => {
    const fetchPage = source(250);
    const rows = await collectPages(fetchPage, 1000, 100);
    expect(rows).toEqual(Array.from({ length: 250 }, (_, i) => i));
    expect(fetchPage.mock.calls).toEqual([
      [0, 100],
      [100, 100],
      [200, 100],
    ]);
  });

  it("never returns more than the cap and asks only for what is missing", async () => {
    const fetchPage = source(5000);
    const rows = await collectPages(fetchPage, 201, 100);
    expect(rows).toHaveLength(201); // page 2 plus one row to detect "more"
    expect(fetchPage.mock.calls.at(-1)).toEqual([200, 1]);
  });

  it("stops on an exact multiple without an endless loop", async () => {
    const fetchPage = source(200);
    expect(await collectPages(fetchPage, 1000, 100)).toHaveLength(200);
    expect(fetchPage).toHaveBeenCalledTimes(3); // last call returns 0 rows
  });
});
