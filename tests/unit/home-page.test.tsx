/**
 * @vitest-environment jsdom
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HomePage from "@/app/page";
import { sq } from "@/lib/i18n/sq";

describe("HomePage", () => {
  it("renders the Albanian heading and lead from the i18n dictionary", () => {
    render(<HomePage />);
    expect(screen.getByRole("heading", { level: 1, name: sq.home.title })).toBeDefined();
    expect(screen.getByText(sq.home.lead)).toBeDefined();
    expect(screen.getByText(sq.home.status)).toBeDefined();
  });

  it("uses a single main landmark", () => {
    render(<HomePage />);
    expect(screen.getAllByRole("main")).toHaveLength(1);
  });
});
