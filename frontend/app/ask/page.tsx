"use client";

import { useState } from "react";
import Link from "next/link";
import { Gavel, ThumbsUp, ThumbsDown } from "lucide-react";
import { NIGERIAN_STATES } from "@/lib/states";
import { useAuth } from "@/lib/auth";
import {
  queryLegalAdvisory,
  getLawyerRecommendations,
  submitFeedback,
  type AdvisoryResult,
  type Lawyer,
} from "@/lib/api";
import AdvisoryResponse from "@/components/AdvisoryResponse";
import LoadingDots from "@/components/LoadingDots";
import LawyerCard from "@/components/LawyerCard";

export default function AskPage() {
  const [state, setState] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<AdvisoryResult | null>(null);
  const [lawyers, setLawyers] = useState<Lawyer[]>([]);
  const [lawyerNote, setLawyerNote] = useState<string | null>(null);
  const [feedbackSent, setFeedbackSent] = useState<null | boolean>(null);
  const { user, ready } = useAuth();

  async function handleSubmit() {
    if (!query.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    setLawyers([]);
    setFeedbackSent(null);
    try {
      const res = await queryLegalAdvisory(query, state, result?.session_id);
      setResult(res);

      // Fetch lawyer recommendations for the detected case type.
      try {
        const lw = await getLawyerRecommendations(res.detected_case_type, state, 3);
        setLawyers(lw.lawyers);
        setLawyerNote(lw.note);
      } catch {
        // Lawyer fetch failure shouldn't block the advisory.
      }
    } catch {
      setError("My Lord is currently unavailable. Please try again shortly.");
    } finally {
      setLoading(false);
    }
  }

  async function handleFeedback(helpful: boolean) {
    if (!result) return;
    setFeedbackSent(helpful);
    try {
      await submitFeedback(result.query_id, helpful);
    } catch {
      // Non-critical; keep the optimistic UI.
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-serif text-3xl font-bold text-navy mb-1">
        Ask My Lord
      </h1>
      <p className="text-muted mb-4">
        Describe your legal situation and receive information grounded in Nigerian law.
      </p>

      {ready && (
        <p className="mb-6 text-sm">
          {user ? (
            <span className="text-muted">
              Signed in as <strong className="text-navy">{user.name}</strong> — your
              questions are saved to your{" "}
              <Link href="/history" className="font-medium text-navy hover:underline">
                history
              </Link>
              .
            </span>
          ) : (
            <span className="text-muted">
              <Link href="/login" className="font-medium text-navy hover:underline">
                Log in
              </Link>{" "}
              to save your questions and revisit the answers later.
            </span>
          )}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left panel — conversation (60%) */}
        <div className="lg:col-span-3 space-y-5">
          <div>
            <label className="block text-sm font-medium text-navy mb-1">
              Your State
            </label>
            <select
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="w-full rounded border border-navy/20 bg-white px-3 py-2 text-sm focus:border-navy focus:outline-none"
            >
              <option value="">Select your state</option>
              {NIGERIAN_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-navy mb-1">
              Describe your legal situation
            </label>
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              rows={6}
              placeholder="Example: My landlord is trying to evict me without notice. What are my rights under Nigerian law?"
              className="w-full rounded border border-navy/20 bg-white px-3 py-2 text-sm focus:border-navy focus:outline-none resize-y"
            />
          </div>

          <button
            onClick={handleSubmit}
            disabled={loading || !query.trim()}
            className="inline-flex items-center gap-2 rounded bg-navy px-6 py-3 font-medium text-white hover:bg-navy-dark transition-colors disabled:opacity-50"
          >
            <Gavel className="h-4 w-4" />
            Ask My Lord
          </button>

          {loading && (
            <div className="rounded border border-navy/15 bg-white p-6">
              <LoadingDots label="My Lord is reviewing relevant Nigerian laws..." />
            </div>
          )}

          {error && (
            <div className="rounded border-l-4 border-red-400 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {result && !loading && (
            <>
              <AdvisoryResponse
                advisory={result.advisory}
                sources={result.sources}
                caseType={result.detected_case_type}
              />

              <div className="flex items-center gap-3 rounded border border-navy/15 bg-white px-4 py-3">
                <span className="text-sm text-muted">Was this helpful?</span>
                <button
                  onClick={() => handleFeedback(true)}
                  className={`inline-flex items-center gap-1 rounded px-3 py-1.5 text-sm transition-colors ${
                    feedbackSent === true
                      ? "bg-navy text-white"
                      : "border border-navy/20 text-navy hover:bg-navy/5"
                  }`}
                >
                  <ThumbsUp className="h-4 w-4" /> Yes
                </button>
                <button
                  onClick={() => handleFeedback(false)}
                  className={`inline-flex items-center gap-1 rounded px-3 py-1.5 text-sm transition-colors ${
                    feedbackSent === false
                      ? "bg-navy text-white"
                      : "border border-navy/20 text-navy hover:bg-navy/5"
                  }`}
                >
                  <ThumbsDown className="h-4 w-4" /> No
                </button>
                {feedbackSent !== null && (
                  <span className="text-sm text-gold-dark">Thank you!</span>
                )}
              </div>
            </>
          )}
        </div>

        {/* Right panel — lawyer recommendations (40%) */}
        <aside className="self-start lg:sticky lg:top-20 lg:col-span-2">
          <h2 className="mb-3 font-serif text-xl font-semibold text-navy">
            Verified Legal Help in This Area
          </h2>

          <div className="space-y-4 lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto lg:pr-1">
            {!result && !loading && (
              <p className="rounded border border-dashed border-navy/20 bg-white/50 p-5 text-sm text-muted">
                Submit your question to see legal-aid recommendations.
              </p>
            )}

            {lawyerNote && (
              <p className="rounded bg-gold/10 px-3 py-2 text-xs text-gold-dark">
                {lawyerNote}
              </p>
            )}

            {lawyers.map((l) => (
              <LawyerCard key={l.id} lawyer={l} />
            ))}

            {result && lawyers.length === 0 && (
              <p className="text-sm text-muted">
                No matching lawyers found for this area yet.
              </p>
            )}

            {result && (
              <Link
                href="/lawyers"
                className="inline-block text-sm font-medium text-navy hover:underline"
              >
                View More Lawyers →
              </Link>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
