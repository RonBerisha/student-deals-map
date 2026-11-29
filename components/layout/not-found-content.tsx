import { ButtonLink } from "@/components/ui/button";
import { routes } from "@/lib/routes";
import { sq } from "@/lib/i18n/sq";

export function NotFoundContent() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-6 py-20">
      <p className="text-sm font-medium text-zinc-600 tabular-nums">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900">
        {sq.notFound.title}
      </h1>
      <p className="mt-3 text-base text-zinc-600">{sq.notFound.text}</p>
      <ButtonLink href={routes.home} className="mt-8 self-start">
        {sq.notFound.home}
      </ButtonLink>
    </div>
  );
}
