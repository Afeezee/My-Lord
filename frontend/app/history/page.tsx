"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { History as HistoryIcon, ChevronDown, ChevronUp } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { getHistory, type HistoryItem } from "@/lib/api";
import AdvisoryResponse from "@/components/AdvisoryResponse";
import LoadingDots from "@/components/LoadingDots";

export default function HistoryPage() {
  const { user, ready } = useAuth();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    getHistory()
      .then((h) => {
        if (!cancelled) {
          setItems(h);
          setOpenId(h.length > 0 ? h[0].id : null); // most recent open by default
        }
      })
      .catch(() => {
        if (!cancelled) setError("Could not load your history. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ready, user]);

  if (ready && !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <HistoryIcon className="mx-auto h-12 w-12 text-gold" />
        <h1 className="mt-4 font-serif text-2xl font-bold text-navy">
          Your question history
        </h1>
        <p className="mt-2 text-muted">
          Log in to view the questions you&apos;ve asked and revisit My Lord&apos;s
          answers.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/login"
            className="rounded bg-navy px-5 py-2.5 font-medium text-white hover:bg-navy-dark"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded border-2 border-navy px-5 py-2.5 font-medium text-navy hover:bg-navy/5"
          >
            Sign up
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6 flex items-center gap-2">
        <HistoryIcon className="h-6 w-6 text-gold" />
        <h1 className="font-serif text-3xl font-bold text-navy">Your History</h1>
      </div>

      {loading && <LoadingDots label="Loading your history..." />}
      {error && (
        <div className="rounded border-l-4 border-red-400 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="rounded border border-dashed border-navy/20 bg-white/50 p-8 text-center text-muted">
          You haven&apos;t asked any questions yet.{" "}
          <Link href="/ask" className="font-medium text-navy hover:underline">
            Ask your first question →
          </Link>
        </div>
      )}

      <div className="space-y-3">
        {items.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div
              key={item.id}
              className="overflow-hidden rounded border border-navy/15 bg-white shadow-sm"
            >
              <button
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="flex w-full items-start justify-between gap-3 p-4 text-left hover:bg-navy/5"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-navy">{item.query}</p>
                  <p className="mt-1 text-xs text-muted">
                    {item.case_type ? `${titleCase(item.case_type)} · ` : ""}
                    {item.created_at
                      ? new Date(item.created_at).toLocaleString()
                      : ""}
                  </p>
                </div>
                {isOpen ? (
                  <ChevronUp className="mt-1 h-5 w-5 shrink-0 text-muted" />
                ) : (
                  <ChevronDown className="mt-1 h-5 w-5 shrink-0 text-muted" />
                )}
              </button>

              {isOpen && (
                <div className="border-t border-navy/10 p-4">
                  <AdvisoryResponse
                    advisory={item.advisory}
                    sources={item.sources}
                    caseType={item.case_type}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function titleCase(s: string) {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}
