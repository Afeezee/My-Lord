"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { NIGERIAN_STATES, PRACTICE_AREAS } from "@/lib/states";
import { getLawyerRecommendations, type Lawyer } from "@/lib/api";
import LawyerCard from "@/components/LawyerCard";
import LoadingDots from "@/components/LoadingDots";

export default function LawyersPage() {
  const [allLawyers, setAllLawyers] = useState<Lawyer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [areaFilter, setAreaFilter] = useState("");

  // Load every practice area once and merge into a unique directory.
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const results = await Promise.all(
          PRACTICE_AREAS.map((area) =>
            getLawyerRecommendations(area, undefined, 10).then((r) => r.lawyers)
          )
        );
        if (cancelled) return;
        const byId = new Map<string, Lawyer>();
        results.flat().forEach((l) => byId.set(l.id, l));
        setAllLawyers(Array.from(byId.values()));
      } catch {
        if (!cancelled) setError("Could not load lawyers. Is the backend running?");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    return allLawyers.filter((l) => {
      const matchesSearch =
        !search ||
        l.full_name.toLowerCase().includes(search.toLowerCase()) ||
        l.specialisations.some((s) =>
          s.toLowerCase().includes(search.toLowerCase())
        );
      const matchesState =
        !stateFilter || l.state === stateFilter || l.nationwide;
      const matchesArea =
        !areaFilter || l.specialisations.some((s) => s === areaFilter);
      return matchesSearch && matchesState && matchesArea;
    });
  }, [allLawyers, search, stateFilter, areaFilter]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-navy mb-1">
            Legal Help Directory
          </h1>
          <p className="text-muted">
            Verified, official legal-aid bodies across Nigeria — plus registered lawyers.
          </p>
        </div>
        <Link
          href="/register"
          className="rounded border-2 border-navy px-4 py-2 text-sm font-medium text-navy transition-colors hover:bg-navy hover:text-white"
        >
          Are you a lawyer? Register →
        </Link>
      </div>

      <div className="mb-8 rounded border-l-4 border-gold bg-gold/10 p-4 text-sm text-ink">
        These are real, publicly listed organisations that offer legal aid, advice
        or referrals — many of them <strong>free</strong>. Always confirm current
        contact details before relying on them.
      </div>

      {/* Filters */}
      <div className="grid gap-3 md:grid-cols-3 mb-8">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or specialisation..."
            className="w-full rounded border border-navy/20 bg-white pl-9 pr-3 py-2 text-sm focus:border-navy focus:outline-none"
          />
        </div>
        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="rounded border border-navy/20 bg-white px-3 py-2 text-sm focus:border-navy focus:outline-none"
        >
          <option value="">All states</option>
          {NIGERIAN_STATES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value)}
          className="rounded border border-navy/20 bg-white px-3 py-2 text-sm focus:border-navy focus:outline-none"
        >
          <option value="">All practice areas</option>
          {PRACTICE_AREAS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      {loading && <LoadingDots label="Loading lawyers..." />}
      {error && (
        <div className="rounded border-l-4 border-red-400 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          <p className="text-sm text-muted mb-4">
            {filtered.length} result{filtered.length === 1 ? "" : "s"} found
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((l) => (
              <LawyerCard key={l.id} lawyer={l} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
