"use client";

interface VersionDigitsProps {
  version: string;
  rolling: boolean;
}

export function VersionDigits({ version, rolling }: VersionDigitsProps) {
  const text = `V${version}`;
  return (
    <span className="inline-flex items-center tabular-nums">
      {text.split("").map((ch, i) => (
        <span key={`${i}-${ch}-${rolling ? "r" : "s"}`} className="digit-slot">
          <span className={`digit-char${rolling ? " is-rolling" : ""}`}>{ch}</span>
        </span>
      ))}
    </span>
  );
}
