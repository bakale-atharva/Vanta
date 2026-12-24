type VantaLogoProps = {
  readonly size?: "sm" | "md" | "lg";
  readonly showWordmark?: boolean;
  readonly className?: string;
};

const ICON_SIZES = {
  sm: 24,
  md: 28,
  lg: 40,
} as const;

export function VantaLogo({
  size = "md",
  showWordmark = true,
  className = "",
}: VantaLogoProps) {
  const px = ICON_SIZES[size];
  const wordmarkClass =
    size === "lg"
      ? "text-2xl font-semibold tracking-tight"
      : size === "sm"
        ? "text-base font-semibold tracking-tight"
        : "text-lg font-semibold tracking-tight";

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`.trim()}>
      <svg
        width={px}
        height={px}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="64" height="64" rx="16" fill="#09090b" />
        <rect
          x="1.5"
          y="1.5"
          width="61"
          height="61"
          rx="14.5"
          stroke="#27272a"
          strokeWidth="2"
        />
        <path d="M15 17L32 49L38.4 36.8L27.8 17H15Z" fill="#fafafa" />
        <path d="M49 17H36.2L32 25L38.4 36.8L49 17Z" fill="#a1a1aa" />
        <circle cx="32" cy="17" r="2.7" fill="#38bdf8" />
      </svg>
      {showWordmark ? (
        <span className={`${wordmarkClass} text-zinc-950 dark:text-zinc-50`}>
          Vanta
        </span>
      ) : null}
    </span>
  );
}
