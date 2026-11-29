import React from "react";

export function LegalSection({
  id,
  heading,
  tone = "emerald",
  children,
}: {
  id: string;
  heading: string;
  tone?: "emerald" | "red";
  children: React.ReactNode;
}) {
  const focusRing =
    tone === "red"
      ? "target:ring-red-500/40 target:bg-red-500/5"
      : "target:ring-emerald-500/40 target:bg-emerald-500/5";

  return (
    <section
      id={id}
      tabIndex={-1}
      className={`space-y-4 pt-4 scroll-mt-20 outline-none target:ring-2 ${focusRing} target:rounded-lg p-3 -m-3 transition-all duration-500`}
    >
      <h2 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        {heading}
      </h2>
      {children}
    </section>
  );
}

export function LegalHashBox({ hash }: { hash: string }) {
  return (
    <p className="font-mono text-xs sm:text-[13px] break-all text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-900 px-3.5 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800">
      {hash}
    </p>
  );
}
