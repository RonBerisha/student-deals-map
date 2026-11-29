import { NotFoundContent } from "@/components/layout/not-found-content";

/** `notFound()` inside public pages (unknown business or category): keeps the site shell. */
export default function PublicNotFound() {
  return <NotFoundContent />;
}
