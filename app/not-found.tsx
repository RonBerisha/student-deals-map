import type { Metadata } from "next";

import { NotFoundContent } from "@/components/layout/not-found-content";
import { sq } from "@/lib/i18n/sq";

export const metadata: Metadata = { title: sq.notFound.title };

/** Unmatched URLs (outside the public layout). */
export default function NotFound() {
  return (
    <main id="main" className="flex flex-1">
      <NotFoundContent />
    </main>
  );
}
