interface FeatureCardProps {
  title: string;
  description: string;
  index: string;
}

export function FeatureCard({ title, description, index }: FeatureCardProps): React.JSX.Element {
  return (
    <article className="group rounded-xl border bg-card p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-glow">
      <span className="text-xs font-semibold tracking-widest text-electric">{index}</span>
      <h3 className="mt-4 text-lg font-semibold text-foreground">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
    </article>
  );
}
