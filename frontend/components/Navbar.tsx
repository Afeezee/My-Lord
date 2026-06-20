"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X, Scale, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth";

const BASE_LINKS = [
  { href: "/", label: "Home" },
  { href: "/ask", label: "Ask a Question" },
  { href: "/lawyers", label: "Find a Lawyer" },
  { href: "/register", label: "For Lawyers" },
  { href: "/about", label: "About" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, ready, logout } = useAuth();

  const links = user
    ? [...BASE_LINKS.slice(0, 3), { href: "/history", label: "History" }, ...BASE_LINKS.slice(3)]
    : BASE_LINKS;

  return (
    <header className="sticky top-0 z-50 bg-parchment/90 backdrop-blur border-b border-navy/10">
      <nav className="mx-auto max-w-6xl px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Scale className="h-6 w-6 text-gold" />
          <span className="font-serif text-2xl font-bold text-navy">My Lord</span>
        </Link>

        <div className="hidden md:flex items-center gap-7">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-sm font-medium text-ink hover:text-navy transition-colors"
            >
              {l.label}
            </Link>
          ))}

          {ready &&
            (user ? (
              <div className="flex items-center gap-3 border-l border-navy/15 pl-5">
                <span className="text-sm font-medium text-navy">
                  Hi, {user.name.split(" ")[0]}
                </span>
                <button
                  onClick={logout}
                  className="inline-flex items-center gap-1 text-sm text-muted hover:text-navy"
                >
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3 border-l border-navy/15 pl-5">
                <Link
                  href="/login"
                  className="text-sm font-medium text-navy hover:underline"
                >
                  Login
                </Link>
                <Link
                  href="/signup"
                  className="rounded bg-navy px-3 py-1.5 text-sm font-medium text-white hover:bg-navy-dark transition-colors"
                >
                  Sign up
                </Link>
              </div>
            ))}
        </div>

        <button
          className="md:hidden text-navy"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {open && (
        <div className="md:hidden border-t border-navy/10 bg-parchment">
          <div className="flex flex-col px-4 py-2">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="py-3 text-sm font-medium text-ink hover:text-navy"
                onClick={() => setOpen(false)}
              >
                {l.label}
              </Link>
            ))}
            <div className="border-t border-navy/10 mt-1 pt-2">
              {user ? (
                <button
                  onClick={() => {
                    logout();
                    setOpen(false);
                  }}
                  className="inline-flex items-center gap-1 py-2 text-sm text-navy"
                >
                  <LogOut className="h-4 w-4" /> Logout ({user.name.split(" ")[0]})
                </button>
              ) : (
                <div className="flex flex-col">
                  <Link
                    href="/login"
                    className="py-2 text-sm font-medium text-navy"
                    onClick={() => setOpen(false)}
                  >
                    Login
                  </Link>
                  <Link
                    href="/signup"
                    className="py-2 text-sm font-medium text-navy"
                    onClick={() => setOpen(false)}
                  >
                    Sign up
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
