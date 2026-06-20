"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Photographs are stored locally in /public/carousel (free-licensed: Unsplash & Pexels).
const SLIDES = [
  { image: "/carousel/justice.jpg", caption: "Understand your rights" },
  { image: "/carousel/books.jpg", caption: "Grounded in Nigerian law" },
  { image: "/carousel/contract.jpg", caption: "Real statutes, plain language" },
  { image: "/carousel/courthouse.jpg", caption: "Justice, made accessible" },
  { image: "/carousel/consult.jpg", caption: "Connect with verified legal help" },
];

export default function HeroCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = useCallback(
    (n: number) => setIndex((n + SLIDES.length) % SLIDES.length),
    []
  );

  useEffect(() => {
    if (paused) return;
    const id = setInterval(
      () => setIndex((i) => (i + 1) % SLIDES.length),
      5000
    );
    return () => clearInterval(id);
  }, [paused]);

  return (
    <section
      className="relative mx-auto mt-6 max-w-6xl overflow-hidden rounded-lg shadow-xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative h-[78vh] min-h-[480px] w-full">
        {SLIDES.map((s, i) => (
          <div
            key={i}
            className={`carousel-slide ${i === index ? "active" : ""}`}
            aria-hidden={i !== index}
          >
            <div
              className="carousel-bg absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url('${s.image}')` }}
            />
          </div>
        ))}

        {/* Legibility overlay */}
        <div className="absolute inset-0 bg-[#0b1b36]/55" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1b36]/90 via-[#0b1b36]/35 to-[#0b1b36]/40" />

        {/* Foreground content */}
        <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
          <span
            key={index}
            className="hero-fade-up mb-5 rounded-full border border-gold/40 bg-white/10 px-4 py-1.5 text-sm font-medium text-gold backdrop-blur"
          >
            {SLIDES[index].caption}
          </span>
          <h1 className="font-serif text-6xl font-bold text-white drop-shadow-lg md:text-7xl">
            My Lord
          </h1>
          <p className="mt-3 font-serif text-xl italic text-gold drop-shadow md:text-2xl">
            Your first counsel. Always available.
          </p>
          <p className="mx-auto mt-5 max-w-2xl text-base text-parchment/95 drop-shadow md:text-lg">
            Understand your legal rights under Nigerian law — instantly.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/ask"
              className="rounded bg-gold px-6 py-3 font-medium text-navy shadow-lg transition-transform hover:scale-105 hover:bg-gold-dark"
            >
              Ask a Legal Question
            </Link>
            <Link
              href="/lawyers"
              className="rounded border-2 border-white/80 px-6 py-3 font-medium text-white transition-colors hover:bg-white/10"
            >
              Find a Lawyer
            </Link>
          </div>
        </div>

        {/* Arrows */}
        <button
          onClick={() => go(index - 1)}
          aria-label="Previous slide"
          className="absolute left-3 top-1/2 z-20 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white backdrop-blur transition-colors hover:bg-white/25"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <button
          onClick={() => go(index + 1)}
          aria-label="Next slide"
          className="absolute right-3 top-1/2 z-20 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white backdrop-blur transition-colors hover:bg-white/25"
        >
          <ChevronRight className="h-6 w-6" />
        </button>

        {/* Dots */}
        <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 gap-2">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              aria-label={`Go to slide ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-2.5 rounded-full transition-all ${
                i === index ? "w-8 bg-gold" : "w-2.5 bg-white/50 hover:bg-white/80"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
