"use client";

import { useMemo } from "react";
import katex from "katex";

export function MathText({
  latex,
  displayMode = true,
}: {
  latex: string;
  displayMode?: boolean;
}) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: false,
        trust: false,
      });
    } catch {
      return "";
    }
  }, [latex, displayMode]);

  if (!html) {
    return <code className="font-mono text-sm">{latex}</code>;
  }

  return (
    <div
      className="overflow-x-auto rounded-md border border-border bg-muted/40 px-4 py-3 text-center"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
