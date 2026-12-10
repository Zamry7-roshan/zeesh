type Props = { className?: string; title?: string };

/** The ZEESH mark from the bottle labels: a Z inside a double diamond. */
export default function Monogram({ className, title }: Props) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      fill="none"
      stroke="currentColor"
    >
      <path d="M32 3 61 32 32 61 3 32Z" strokeWidth="1.6" />
      <path d="M32 9.5 54.5 32 32 54.5 9.5 32Z" strokeWidth="0.8" />
      <path d="M24.5 23.5h15L24.5 40.5h15" strokeWidth="2.2" strokeLinejoin="miter" />
    </svg>
  );
}
