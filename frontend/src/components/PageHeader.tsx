interface PageHeaderProps {
  title: string;
  subtitle?: string;
  meta?: string;
  action?: React.ReactNode;
}

export function PageHeader({ title, subtitle, meta, action }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex items-baseline gap-3">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">
            {title}
          </h1>
          {meta && <span className="font-mono text-xs text-ink-faint">{meta}</span>}
        </div>
        {subtitle && <p className="mt-1.5 text-sm text-ink-dim">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
