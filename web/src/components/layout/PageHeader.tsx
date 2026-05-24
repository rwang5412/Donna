interface PageHeaderProps {
  title: string;
  description?: string;
  eyebrow?: string;
}

export function PageHeader({ title, description, eyebrow }: PageHeaderProps) {
  return (
    <div className="mb-8 lg:mb-10">
      {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
      <h2 className="font-serif text-2xl lg:text-3xl font-semibold text-zinc-900 tracking-tight">
        {title}
      </h2>
      {description && (
        <p className="mt-3 text-sm lg:text-base text-zinc-600 max-w-2xl leading-relaxed">
          {description}
        </p>
      )}
      <div className="mt-6 h-px w-full max-w-xl bg-gradient-to-r from-zinc-300 via-zinc-200 to-transparent" />
    </div>
  );
}
