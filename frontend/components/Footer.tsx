export default function Footer() {
  return (
    <footer className="border-t border-navy/10 bg-navy text-parchment/90">
      <div className="mx-auto max-w-6xl px-4 py-8 text-center text-sm">
        <p className="font-serif text-lg text-gold mb-1">My Lord</p>
        <p>Your first counsel. Always available.</p>
        <p className="mt-3 text-parchment/60">
          © 2026 My Lord · Developed by{" "}
          <a
            href="https://cereustechnologies.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gold hover:underline"
          >
            Cereus Technologies
          </a>
        </p>
      </div>
    </footer>
  );
}
