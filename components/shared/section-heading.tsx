interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  inverted?: boolean;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  inverted = false,
}: SectionHeadingProps): React.JSX.Element {
  return (
    <div className="max-w-2xl">
      <p
        className={`text-xs font-semibold uppercase tracking-[0.2em] ${inverted ? "text-electric" : "text-electric"}`}
      >
        {eyebrow}
      </p>
      <h2
        className={`mt-3 text-3xl font-bold tracking-tight sm:text-4xl ${
          inverted ? "text-white" : "text-foreground"
        }`}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={`mt-4 text-base leading-7 ${inverted ? "text-slate-300" : "text-muted-foreground"}`}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
