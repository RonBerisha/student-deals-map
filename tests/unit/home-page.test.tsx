/** @vitest-environment jsdom */
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import HomePage from "@/app/page";
import { sq } from "@/lib/i18n/sq";

test("home page renders the Albanian heading from the dictionary", () => {
  render(<HomePage />);
  expect(screen.getByRole("heading", { level: 1, name: sq.home.title })).toBeDefined();
  expect(screen.getByText(sq.home.lead)).toBeDefined();
});
