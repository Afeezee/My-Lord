export default function LoadingDots({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-navy">
      <span className="flex gap-1">
        <span className="loading-dot h-2.5 w-2.5 rounded-full bg-gold" style={{ animationDelay: "0s" }} />
        <span className="loading-dot h-2.5 w-2.5 rounded-full bg-gold" style={{ animationDelay: "0.2s" }} />
        <span className="loading-dot h-2.5 w-2.5 rounded-full bg-gold" style={{ animationDelay: "0.4s" }} />
      </span>
      {label && <span className="text-sm font-medium">{label}</span>}
    </div>
  );
}
