"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { NAV_ITEMS } from "@/lib/navigation";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="flex w-56 shrink-0 flex-col border-r border-ns-border bg-ns-surface">
      <div className="border-b border-ns-border px-4 py-4">
        <p className="flex items-center gap-2 font-mono text-sm font-semibold tracking-tight text-ns-text">
          <span aria-hidden="true" className="inline-block size-2.5 rounded-full border-2 border-ns-accent" />
          NetScope
        </p>
        <p className="mt-0.5 text-[11px] leading-snug text-ns-faint">Understand Your Network.</p>
      </div>
      <ul className="flex-1 space-y-0.5 p-2">
        {NAV_ITEMS.map((item) => {
          if (item.milestone !== null) {
            // Not yet functional: rendered as plain text, not as a link or button.
            return (
              <li key={item.href}>
                <span
                  aria-disabled="true"
                  title={`Available in Milestone ${item.milestone}`}
                  className="flex items-center justify-between rounded px-3 py-1.5 text-sm text-ns-faint"
                >
                  {item.label}
                  <span className="rounded border border-ns-border px-1 font-mono text-[10px]">
                    M{item.milestone}
                  </span>
                </span>
              </li>
            );
          }
          const active = pathname === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded px-3 py-1.5 text-sm ${
                  active
                    ? "bg-ns-raised text-ns-text shadow-[inset_2px_0_0_var(--color-ns-accent)]"
                    : "text-ns-muted hover:bg-ns-raised hover:text-ns-text"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="border-t border-ns-border px-4 py-3 text-[11px] text-ns-faint">
        For authorized networks only.
      </p>
    </nav>
  );
}
