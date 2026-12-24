import { WarningIcon } from '@phosphor-icons/react/ssr';

/** Something that has to be settled before the site goes live. */
export function ToDecide({ children }: { children: React.ReactNode }) {
  return (
    <p className="border-foreground text-small flex gap-2.5 rounded-2xl border-[1.5px] px-4 py-3 font-bold">
      <WarningIcon weight="fill" aria-hidden className="size-5 shrink-0" />
      {children}
    </p>
  );
}
