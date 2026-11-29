import { Container, PageHeader } from "@/components/ui/layout";
import { sq } from "@/lib/i18n/sq";

type ProsePageProps = {
  readonly title: string;
  readonly paragraphs?: readonly string[];
  readonly sections?: ReadonlyArray<{ readonly heading: string; readonly text: string }>;
  readonly draft?: boolean;
};

/** Static content pages (§3.4). Text comes from the dictionary and is rendered as plain text. */
export function ProsePage({
  title,
  paragraphs = [],
  sections = [],
  draft = false,
}: ProsePageProps) {
  return (
    <Container className="max-w-3xl space-y-8 py-10">
      <PageHeader title={title} />
      {draft ? (
        <p
          role="note"
          className="rounded-card border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          {sq.pages.draftNotice}
        </p>
      ) : null}
      {paragraphs.map((paragraph) => (
        <p key={paragraph} className="text-base leading-relaxed text-zinc-700">
          {paragraph}
        </p>
      ))}
      {sections.map((section) => (
        <section key={section.heading} className="space-y-2">
          <h2 className="text-lg font-semibold text-zinc-900">{section.heading}</h2>
          <p className="text-base leading-relaxed text-zinc-700">{section.text}</p>
        </section>
      ))}
    </Container>
  );
}
