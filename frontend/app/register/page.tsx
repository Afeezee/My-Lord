"use client";

import { useState } from "react";
import { CheckCircle2, ScrollText } from "lucide-react";
import { NIGERIAN_STATES, PRACTICE_AREAS } from "@/lib/states";
import { registerLawyer } from "@/lib/api";

export default function RegisterPage() {
  const [form, setForm] = useState({
    full_name: "",
    bar_number: "",
    email: "",
    phone: "",
    state: "",
    city: "",
    years_experience: "",
    bio: "",
  });
  const [specs, setSpecs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  function update(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function toggleSpec(area: string) {
    setSpecs((s) =>
      s.includes(area) ? s.filter((a) => a !== area) : [...s, area]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.full_name.trim() || !form.state) {
      setError("Please provide at least your full name and state.");
      return;
    }
    setLoading(true);
    try {
      await registerLawyer({
        full_name: form.full_name.trim(),
        bar_number: form.bar_number || undefined,
        email: form.email || undefined,
        phone: form.phone || undefined,
        state: form.state,
        city: form.city || undefined,
        years_experience: form.years_experience
          ? parseInt(form.years_experience, 10)
          : 0,
        bio: form.bio || undefined,
        specialisations: specs,
      });
      setDone(true);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data
          ?.detail || "Registration failed. Please try again shortly.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-gold" />
        <h1 className="mt-4 font-serif text-3xl font-bold text-navy">
          Registration received
        </h1>
        <p className="mx-auto mt-3 max-w-md text-muted">
          Thank you for registering with My Lord. Your details are{" "}
          <strong>pending verification</strong> and will appear in the directory
          once our team has confirmed your enrolment at the Nigerian Bar.
        </p>
      </div>
    );
  }

  const inputClass =
    "w-full rounded border border-navy/20 bg-white px-3 py-2 text-sm focus:border-navy focus:outline-none";

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-2 flex items-center gap-2">
        <ScrollText className="h-6 w-6 text-gold" />
        <h1 className="font-serif text-3xl font-bold text-navy">
          Register as a Lawyer
        </h1>
      </div>
      <p className="mb-6 text-muted">
        Are you a practising Nigerian lawyer? Add yourself to the My Lord
        directory. Submissions are reviewed and only appear publicly after
        verification — you are in control of your listing.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Full name *">
            <input
              className={inputClass}
              value={form.full_name}
              onChange={(e) => update("full_name", e.target.value)}
              placeholder="Barr. ..."
            />
          </Field>
          <Field label="Bar / SCN enrolment number">
            <input
              className={inputClass}
              value={form.bar_number}
              onChange={(e) => update("bar_number", e.target.value)}
              placeholder="e.g. SCN/2015/12345"
            />
          </Field>
          <Field label="Email">
            <input
              type="email"
              className={inputClass}
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
            />
          </Field>
          <Field label="Phone">
            <input
              className={inputClass}
              value={form.phone}
              onChange={(e) => update("phone", e.target.value)}
            />
          </Field>
          <Field label="State *">
            <select
              className={inputClass}
              value={form.state}
              onChange={(e) => update("state", e.target.value)}
            >
              <option value="">Select your state</option>
              {NIGERIAN_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>
          <Field label="City">
            <input
              className={inputClass}
              value={form.city}
              onChange={(e) => update("city", e.target.value)}
            />
          </Field>
          <Field label="Years of experience">
            <input
              type="number"
              min="0"
              className={inputClass}
              value={form.years_experience}
              onChange={(e) => update("years_experience", e.target.value)}
            />
          </Field>
        </div>

        <Field label="Practice areas">
          <div className="flex flex-wrap gap-2">
            {PRACTICE_AREAS.map((area) => (
              <button
                key={area}
                type="button"
                onClick={() => toggleSpec(area)}
                className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                  specs.includes(area)
                    ? "border-navy bg-navy text-white"
                    : "border-navy/20 text-navy hover:bg-navy/5"
                }`}
              >
                {area}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Short bio">
          <textarea
            rows={4}
            className={`${inputClass} resize-y`}
            value={form.bio}
            onChange={(e) => update("bio", e.target.value)}
            placeholder="Briefly describe your practice and experience..."
          />
        </Field>

        {error && (
          <div className="rounded border-l-4 border-red-400 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="rounded bg-navy px-6 py-3 font-medium text-white transition-colors hover:bg-navy-dark disabled:opacity-50"
        >
          {loading ? "Submitting..." : "Submit registration"}
        </button>
      </form>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-navy">{label}</span>
      {children}
    </label>
  );
}
