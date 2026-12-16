import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  ReactNode,
} from "react";

type Tone = "neutral" | "accent" | "success" | "warning" | "danger";

const toneClasses: Record<Tone, string> = {
  neutral: "border-border bg-surface-raised text-ink",
  accent: "border-accent/50 bg-accent/[0.12] text-accent",
  success: "border-success/50 bg-success-soft text-success",
  warning: "border-warning/50 bg-warning-soft text-warning",
  danger: "border-danger/50 bg-danger-soft text-danger",
};

export function cn(
  ...values: Array<string | false | null | undefined>
): string {
  return values.filter(Boolean).join(" ");
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "icon";
}) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex min-h-touch items-center justify-center gap-1.5 rounded-control border font-bold transition disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" && "min-h-8 px-2.5 py-1 text-xs md:text-sm",
        size === "md" && "px-3 py-1.5 text-sm",
        size === "icon" && "size-touch p-0",
        variant === "primary" &&
          "border-accent bg-accent text-accent-ink hover:bg-accent/90",
        variant === "secondary" &&
          "border-border-strong bg-surface-raised text-ink hover:border-accent/60 hover:text-accent",
        variant === "ghost" &&
          "border-transparent bg-transparent text-muted hover:text-accent",
        variant === "danger" &&
          "border-danger/60 bg-danger-soft text-danger hover:border-danger",
        className,
      )}
    />
  );
}

export function Badge({
  tone = "neutral",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      {...props}
      className={cn(
        "inline-flex min-h-6 items-center rounded-full border px-2 text-[0.7rem] font-extrabold uppercase tracking-wide",
        toneClasses[tone],
        className,
      )}
    />
  );
}

export function Panel({
  className,
  ...props
}: HTMLAttributes<HTMLElement>) {
  return (
    <section
      {...props}
      className={cn(
        "rounded-panel border border-border bg-surface p-3 shadow-panel md:p-3.5",
        className,
      )}
    />
  );
}

export function MetricTile({
  label,
  value,
  helper,
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  helper?: ReactNode;
  tone?: Tone;
}) {
  return (
    <div className={cn("rounded-control border p-3", toneClasses[tone])}>
      <div className="text-[0.7rem] font-extrabold uppercase text-muted">{label}</div>
      <div className="mt-1 text-2xl font-black text-ink">{value}</div>
      {helper ? <div className="mt-0.5 text-xs text-muted">{helper}</div> : null}
    </div>
  );
}

export function ProgressBar({
  value,
  max = 100,
  label,
  className,
}: {
  value: number;
  max?: number;
  label?: string;
  className?: string;
}) {
  const percent = max <= 0 ? 0 : Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className={cn("space-y-1", className)}>
      {label ? <div className="text-sm font-bold text-muted">{label}</div> : null}
      <div
        className="h-2 overflow-hidden rounded-full bg-surface-elevated"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export function OperationalAlert({
  title,
  what,
  why,
  next,
  tone = "warning",
  action,
}: {
  title: string;
  what: ReactNode;
  why?: ReactNode;
  next: ReactNode;
  tone?: Exclude<Tone, "accent">;
  action?: ReactNode;
}) {
  return (
    <Panel className={cn("border-l-4", toneClasses[tone])}>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h3 className="text-base font-black text-ink">{title}</h3>
          <dl className="mt-2 grid gap-2 text-sm md:grid-cols-[8.5rem_minmax(0,1fr)]">
            <dt className="font-extrabold uppercase text-muted">Qué pasó</dt>
            <dd className="text-ink">{what}</dd>
            {why ? (
              <>
                <dt className="font-extrabold uppercase text-muted">Por qué importa</dt>
                <dd className="text-ink">{why}</dd>
              </>
            ) : null}
            <dt className="font-extrabold uppercase text-muted">Qué hacer ahora</dt>
            <dd className="text-ink">{next}</dd>
          </dl>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    </Panel>
  );
}
