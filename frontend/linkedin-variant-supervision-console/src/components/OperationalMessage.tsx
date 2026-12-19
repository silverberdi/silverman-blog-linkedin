import type { ReactNode } from "react";

export type OperationalTone =
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "info";

export function OperationalMessage({
  tone = "neutral",
  title,
  what,
  why,
  next,
  notAutomatic,
  children,
  testId,
  className,
  compact = false,
  detailsLabel = "Ver detalle",
}: {
  tone?: OperationalTone;
  title: string;
  what: ReactNode;
  why?: ReactNode;
  next?: ReactNode;
  notAutomatic?: ReactNode;
  children?: ReactNode;
  testId?: string;
  className?: string;
  compact?: boolean;
  detailsLabel?: string;
}) {
  const hasDetails = Boolean(why || notAutomatic);
  return (
    <section
      className={`operational-message tone-${tone}${compact ? " is-compact" : ""}${className ? ` ${className}` : ""}`}
      data-testid={testId}
      aria-label={title}
    >
      <header className="operational-message-header">
        <span className={`operational-tone-dot tone-${tone}`} aria-hidden="true" />
        <h4>{title}</h4>
      </header>
      <dl className="operational-message-body">
        <div>
          <dt>Qué pasó</dt>
          <dd>{what}</dd>
        </div>
        {next ? (
          <div>
            <dt>Qué hacer ahora</dt>
            <dd>{next}</dd>
          </div>
        ) : null}
        {compact && hasDetails ? null : (
          <>
            {why ? (
              <div>
                <dt>Por qué importa</dt>
                <dd>{why}</dd>
              </div>
            ) : null}
            {notAutomatic ? (
              <div>
                <dt>Qué no hará el sistema automáticamente</dt>
                <dd>{notAutomatic}</dd>
              </div>
            ) : null}
          </>
        )}
      </dl>
      {compact && hasDetails ? (
        <details className="operational-message-details">
          <summary>{detailsLabel}</summary>
          <dl className="operational-message-body operational-message-body-detail">
            {why ? (
              <div>
                <dt>Por qué importa</dt>
                <dd>{why}</dd>
              </div>
            ) : null}
            {notAutomatic ? (
              <div>
                <dt>Qué no hará el sistema automáticamente</dt>
                <dd>{notAutomatic}</dd>
              </div>
            ) : null}
          </dl>
        </details>
      ) : null}
      {children}
    </section>
  );
}

export function StatusBadge({
  tone = "neutral",
  children,
  testId,
}: {
  tone?: OperationalTone;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <span className={`status-badge tone-${tone}`} data-testid={testId}>
      {children}
    </span>
  );
}
