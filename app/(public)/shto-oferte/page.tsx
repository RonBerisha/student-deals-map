import type { Metadata } from "next";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea, hintId } from "@/components/ui/field";
import { Container, PageHeader } from "@/components/ui/layout";
import { getCategories } from "@/lib/data/catalog";
import { sq } from "@/lib/i18n/sq";

export const metadata: Metadata = {
  title: sq.submit.title,
  description: sq.submit.lead,
};

/**
 * FR-12 submission form layout (Milestone 3: UI preview). Milestone 6 adds the multi-step flow,
 * shared Zod validation, image upload, Turnstile, rate limiting and the Server Action.
 */
export default async function SubmitPage() {
  const categories = await getCategories();
  const f = sq.submit.fields;

  return (
    <Container className="grid gap-10 py-8 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-8">
        <PageHeader title={sq.submit.title} lead={sq.submit.lead} />

        <p
          role="note"
          className="rounded-card border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700"
        >
          {sq.submit.previewNotice}
        </p>

        <form className="space-y-8" aria-describedby="submit-preview-note">
          <Section title={sq.submit.sections.business}>
            <Field id="business-name" label={f.name}>
              <Input id="business-name" name="name" autoComplete="organization" maxLength={120} />
            </Field>
            <Field id="business-category" label={f.category}>
              <Select id="business-category" name="category" defaultValue="">
                <option value="" disabled>
                  {f.categoryPlaceholder}
                </option>
                {categories.map((category) => (
                  <option key={category.id} value={category.slug}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="business-description" label={f.description}>
              <Textarea id="business-description" name="description" maxLength={2000} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="business-phone" label={f.phone}>
                <Input
                  id="business-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                />
              </Field>
              <Field id="business-website" label={f.website}>
                <Input id="business-website" name="website" type="text" inputMode="url" />
              </Field>
            </div>
          </Section>

          <Section title={sq.submit.sections.location}>
            <Field id="business-address" label={f.address} hint={f.locationHint}>
              <Input
                id="business-address"
                name="address"
                autoComplete="street-address"
                maxLength={200}
                aria-describedby={hintId("business-address")}
              />
            </Field>
          </Section>

          <Section title={sq.submit.sections.offer}>
            <Field id="offer-title" label={f.offerTitle}>
              <Input
                id="offer-title"
                name="offerTitle"
                placeholder={f.offerTitlePlaceholder}
                maxLength={120}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="offer-type" label={f.discountType}>
                <Select id="offer-type" name="discountType" defaultValue="percentage">
                  {Object.entries(sq.submit.discountTypes).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field id="offer-value" label={f.discountValue}>
                <Input
                  id="offer-value"
                  name="discountValue"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                />
              </Field>
            </div>
            <Field id="offer-conditions" label={f.conditions}>
              <Textarea
                id="offer-conditions"
                name="conditions"
                rows={3}
                placeholder={f.conditionsPlaceholder}
                maxLength={1000}
              />
            </Field>
            <Checkbox
              id="offer-student-id"
              name="requiresStudentId"
              label={f.requiresStudentId}
              defaultChecked
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="offer-starts" label={f.startsAt}>
                <Input id="offer-starts" name="startsAt" type="date" />
              </Field>
              <Field id="offer-expires" label={f.expiresAt}>
                <Input id="offer-expires" name="expiresAt" type="date" />
              </Field>
            </div>
          </Section>

          <Section title={sq.submit.sections.photos}>
            <Field id="business-photos" label={sq.submit.sections.photos} hint={f.photosHint}>
              <Input
                id="business-photos"
                name="photos"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                aria-describedby={hintId("business-photos")}
                className="py-2"
              />
            </Field>
          </Section>

          <Section title={sq.submit.sections.contact} description={f.contactPrivate}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="contact-name" label={f.contactName}>
                <Input id="contact-name" name="contactName" autoComplete="name" />
              </Field>
              <Field id="contact-email" label={f.contactEmail}>
                <Input id="contact-email" name="contactEmail" type="email" autoComplete="email" />
              </Field>
            </div>
            <div>
              <Checkbox id="consent-accuracy" name="consentAccuracy" label={f.consentAccuracy} />
              <Checkbox id="consent-images" name="consentImages" label={f.consentImages} />
              <Checkbox id="consent-privacy" name="consentPrivacy" label={f.consentPrivacy} />
            </div>
          </Section>

          <div className="space-y-2">
            <Button type="button" disabled aria-disabled="true">
              {sq.submit.submitButton}
            </Button>
            <p id="submit-preview-note" className="text-sm text-zinc-600">
              {sq.submit.previewNotice}
            </p>
          </div>
        </form>
      </div>

      <aside className="h-fit rounded-card border border-zinc-200 p-5 lg:sticky lg:top-24">
        <h2 className="text-base font-semibold text-zinc-900">{sq.submit.stepsTitle}</h2>
        <ol className="mt-4 space-y-4">
          {sq.submit.steps.map((step, index) => (
            <li key={step} className="flex gap-3 text-sm text-zinc-700">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-white tabular-nums">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </aside>
    </Container>
  );
}

function Section({
  title,
  description,
  children,
}: {
  readonly title: string;
  readonly description?: string;
  readonly children: ReactNode;
}) {
  return (
    <fieldset className="space-y-4 rounded-card border border-zinc-200 p-4 sm:p-6">
      <legend className="px-1 text-base font-semibold text-zinc-900">{title}</legend>
      {description ? <p className="text-sm text-zinc-600">{description}</p> : null}
      {children}
    </fieldset>
  );
}
