import type { Metadata } from "next";

import { ProsePage } from "@/components/layout/prose-page";
import { sq } from "@/lib/i18n/sq";

const page = sq.pages.privacy;

export const metadata: Metadata = { title: page.title };

export default function Page() {
  return <ProsePage title={page.title} sections={page.sections} draft />;
}
