"use client";

import { useState } from "react";
import {
  BadgeCheck,
  Star,
  MapPin,
  Mail,
  Phone,
  Globe,
  Landmark,
} from "lucide-react";
import type { Lawyer } from "@/lib/api";

export default function LawyerCard({ lawyer }: { lawyer: Lawyer }) {
  const [showContact, setShowContact] = useState(false);
  const isOrg = lawyer.entity_type === "organisation";

  return (
    <div className="card-hover flex h-full flex-col rounded border border-navy/15 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          {isOrg ? (
            <Landmark className="h-5 w-5 shrink-0 text-gold" />
          ) : (
            <BadgeCheck className="h-5 w-5 shrink-0 text-gold" />
          )}
          <h3 className="font-serif text-lg font-semibold leading-tight text-navy">
            {lawyer.full_name}
          </h3>
        </div>
        {isOrg ? (
          <span className="whitespace-nowrap rounded-full bg-gold/15 px-2 py-0.5 text-xs font-medium text-gold-dark">
            Official
          </span>
        ) : lawyer.rating > 0 ? (
          <span className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-medium text-gold-dark">
            <Star className="h-4 w-4 fill-gold text-gold" />
            {lawyer.rating.toFixed(1)}
          </span>
        ) : (
          <span className="whitespace-nowrap rounded-full bg-navy/5 px-2 py-0.5 text-xs text-muted">
            New
          </span>
        )}
      </div>

      <p className="mt-1 flex items-start gap-1 text-sm text-muted">
        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          {lawyer.nationwide
            ? "Nationwide — offices across the states"
            : isOrg && lawyer.address
            ? lawyer.address
            : `${lawyer.city ? `${lawyer.city}, ` : ""}${lawyer.state}`}
        </span>
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {lawyer.specialisations.map((s) => (
          <span
            key={s}
            className="rounded-full bg-navy/5 px-2.5 py-0.5 text-xs text-navy"
          >
            {s}
          </span>
        ))}
      </div>

      {lawyer.bio && (
        <p className="mt-3 text-xs leading-relaxed text-muted">{lawyer.bio}</p>
      )}

      {!isOrg && lawyer.years_experience > 0 && (
        <p className="mt-3 text-xs text-muted">
          {lawyer.years_experience} years of experience
        </p>
      )}

      <div className="mt-auto" />

      {lawyer.website && (
        <a
          href={lawyer.website}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-2 text-sm text-navy hover:underline"
        >
          <Globe className="h-4 w-4 shrink-0" />
          Visit official website
        </a>
      )}

      {(lawyer.contact.email || lawyer.contact.phone) &&
        (!showContact ? (
          <button
            onClick={() => setShowContact(true)}
            className="mt-3 w-full rounded bg-navy px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-dark"
          >
            Show contact
          </button>
        ) : (
          <div className="mt-3 space-y-1.5 rounded bg-parchment p-3 text-sm">
            {lawyer.contact.email && (
              <a
                href={`mailto:${lawyer.contact.email}`}
                className="flex items-center gap-2 break-all text-navy hover:underline"
              >
                <Mail className="h-4 w-4 shrink-0" />
                {lawyer.contact.email}
              </a>
            )}
            {lawyer.contact.phone && (
              <a
                href={`tel:${lawyer.contact.phone.replace(/[^+\d]/g, "")}`}
                className="flex items-center gap-2 text-navy hover:underline"
              >
                <Phone className="h-4 w-4 shrink-0" />
                {lawyer.contact.phone}
              </a>
            )}
          </div>
        ))}
    </div>
  );
}
