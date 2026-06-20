export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-serif text-3xl font-bold text-navy mb-6">
        About My Lord
      </h1>

      <section className="space-y-4 text-ink">
        <p>
          <strong className="text-navy">My Lord</strong> is an AI-powered online
          legal advisory system focused on Nigerian law. It helps everyday people
          understand their legal situation in plain language and points them toward
          verified lawyers who can help further.
        </p>

        <div className="rounded border border-navy/15 bg-white p-5">
          <h2 className="font-serif text-xl font-semibold text-navy mb-2">
            What My Lord is — and is not
          </h2>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            <li>
              <strong>It provides legal information</strong> drawn from Nigerian
              legal documents, with the sources shown.
            </li>
            <li>
              <strong>It is not a substitute for legal advice.</strong> Only a
              licensed Nigerian lawyer can advise on your specific case.
            </li>
          </ul>
        </div>

        <div className="rounded border border-navy/15 bg-white p-5">
          <h2 className="font-serif text-xl font-semibold text-navy mb-2">
            How the AI works
          </h2>
          <p className="text-sm">
            When you ask a question, My Lord reads the most relevant Nigerian legal
            documents in its knowledge base and answers strictly based on what those
            documents say — citing them as it goes. If it cannot find a relevant
            provision, it will tell you so rather than guess.
          </p>
        </div>

        <div className="rounded border-l-4 border-gold bg-gold/10 p-5 text-sm">
          <h2 className="font-serif text-lg font-semibold text-gold-dark mb-2">
            Disclaimer
          </h2>
          <p>
            The information provided by My Lord is for educational purposes only and
            does not constitute legal advice. No lawyer–client relationship is created
            by using this system. Laws change and individual circumstances differ —
            always consult a licensed Nigerian lawyer for professional guidance on your
            specific situation.
          </p>
        </div>

        <div className="rounded border border-navy/15 bg-white p-5 text-sm">
          <h2 className="font-serif text-xl font-semibold text-navy mb-2">
            Credits
          </h2>
          <p>
            Developed by{" "}
            <a
              href="https://cereustechnologies.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-navy hover:underline"
            >
              Cereus Technologies
            </a>
            . © 2026 My Lord.
          </p>
        </div>
      </section>
    </div>
  );
}
