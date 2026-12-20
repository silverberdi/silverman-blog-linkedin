import {
  OPERATOR_UI_API_BASE_URL_KEY,
  type OperatorUiConfigResult,
} from "../config/operatorUiConfig";

/**
 * Fail-closed operator-visible panel when separated-UI config or pairing fails.
 * Names env keys only — never secret values.
 */
export function ConfigBlockedScreen({
  result,
}: {
  result: Extract<OperatorUiConfigResult, { ok: false }>;
}) {
  const heading =
    result.reason === "pairing"
      ? "Emparejamiento de ambiente bloqueado"
      : "Configuración requerida";
  const detail =
    result.reason === "pairing"
      ? "La supervisión autenticada y las acciones quedan bloqueadas hasta que la UI y la API apunten al mismo ambiente."
      : "La consola no llamará al worker API mientras este bloqueo esté activo.";

  return (
    <main
      className="min-h-screen bg-canvas px-4 py-6 text-ink sm:px-6"
      data-testid="config-blocked-screen"
      role="alert"
    >
      <header className="mx-auto flex max-w-6xl flex-col gap-1 border-b border-border pb-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.22em] text-accent">
            Silverman
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-normal text-ink">
            {heading}
          </h1>
        </div>
      </header>
      <section
        className="mx-auto mt-6 max-w-6xl rounded-panel border border-danger/50 bg-danger-soft p-5 shadow-panel"
        data-testid="config-blocked-panel"
      >
        <div className="text-lg font-black text-danger" role="status">
          {result.message}
        </div>
        <p className="mt-4 text-sm leading-relaxed text-ink">
          Llaves de configuración requeridas:{" "}
          <code
            className="rounded bg-canvas px-2 py-1 text-accent"
            data-testid="config-blocked-keys"
          >
            {result.requiredKeys.join(", ") || OPERATOR_UI_API_BASE_URL_KEY}
          </code>
          . {detail}
        </p>
      </section>
    </main>
  );
}
