"use client";

import ReactMarkdown from "react-markdown";
import { FileText } from "lucide-react";

export default function AdvisoryResponse({
  advisory,
  sources,
  caseType,
}: {
  advisory: string;
  sources: string[];
  caseType: string;
}) {
  return (
    <div className="rounded border border-navy/15 bg-white p-6 shadow-sm">
      {caseType && (
        <span className="inline-block mb-4 rounded bg-navy/5 px-3 py-1 text-xs font-medium text-navy">
          📋 Detected area: {titleCase(caseType)}
        </span>
      )}

      <div className="advisory-prose text-ink">
        <ReactMarkdown>{advisory}</ReactMarkdown>
      </div>

      {sources && sources.length > 0 && (
        <div className="mt-5 border-t border-navy/10 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">
            Sources
          </p>
          <div className="flex flex-wrap gap-2">
            {sources.map((s) => (
              <span
                key={s}
                className="inline-flex items-center gap-1 rounded bg-gold/10 px-2.5 py-1 text-xs font-medium text-gold-dark"
              >
                <FileText className="h-3.5 w-3.5" />
                {s}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function titleCase(s: string) {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}
