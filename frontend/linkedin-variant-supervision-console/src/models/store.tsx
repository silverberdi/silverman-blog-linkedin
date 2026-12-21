import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ApiError } from "../api/errors";
import type { SupervisionApiClient } from "../api/client";
import { apiClient } from "../api/client";
import {
  effectiveCapabilities,
  sessionBannerKind,
  sessionBannerText,
  sessionStateFromApiError,
  type SessionState,
} from "../api/session";
import {
  currentLocalMonth,
  currentLocalWeek,
  localDayKey,
  monthCursorFromDayKey,
  monthsCoveringLocalMonth,
  monthsCoveringWeek,
  sundayLocalWeekStart,
  type MonthCursor,
  type WeekCursor,
} from "./dateHelpers";
import {
  applyFilters,
  countHiddenCritical,
  defaultFilters,
  deriveOperationalCounts,
  emptyOperationalCounts,
  mergeCountUniverse,
  mergeScheduleSnapshots,
  normalizePendingSupervision,
  normalizeScheduleVisibility,
  supervisionToFilterable,
  type ConsoleView,
  type FilterState,
  type OperationalCounts,
  type ScheduleEditorTarget,
  type ScheduleItem,
  type ScheduleSnapshot,
  type SupervisionItem,
  type SupervisionSnapshot,
} from "./supervision";
import type { WorkArea } from "./workArea";

export type BannerKind = "info" | "ok" | "warn" | "error" | "";

export interface BannerState {
  kind: BannerKind;
  text: string;
}

/** Toast kinds for ephemeral overlay feedback (US-040H). */
export type ToastKind = "ok" | "info" | "warn" | "error";

export interface ToastItem {
  id: string;
  kind: ToastKind;
  text: string;
}

export interface PushToastInput {
  kind: ToastKind;
  text: string;
}

const TOAST_AUTO_DISMISS_MS = 5000;
const TOAST_MAX_VISIBLE = 3;

/**
 * US-105 — documented default interval for authenticated periodic
 * schedule-visibility + pending-supervision refresh (reads only).
 */
/** Read-only refresh while the tab is visible. Publishing is never triggered here. */
export const SCHEDULE_PERIODIC_REFRESH_INTERVAL_MS = 120_000;

function newToastId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export type MetricFocusKey =
  | "upcoming"
  | "pending"
  | "dueSoon"
  | "deferred"
  | "blocked"
  | "failed"
  | "recentlyPublished";

interface SupervisionStoreValue {
  snapshot: SupervisionSnapshot | null;
  scheduleSnapshot: ScheduleSnapshot | null;
  /** US-106 primary work-area destination. */
  activeWorkArea: WorkArea;
  setActiveWorkArea: (area: WorkArea) => void;
  /** US-108 selected Artículo by ID técnico (campaign_id). */
  selectedArticleId: string | null;
  setSelectedArticleId: (campaignId: string | null) => void;
  /** US-108 honest not-found when deep-linked ID técnico is missing. */
  articleNotFoundId: string | null;
  setArticleNotFoundId: (campaignId: string | null) => void;
  /** US-112 selected Drafts IA draft_id for deep-link / list selection. */
  selectedDraftId: string | null;
  setSelectedDraftId: (draftId: string | null) => void;
  /** US-112 selected Backlog item_id for deep-link / list selection. */
  selectedBacklogItemId: string | null;
  setSelectedBacklogItemId: (itemId: string | null) => void;
  /** US-110 — focus LinkedIn Health panel after inbox navigation. */
  sistemaHealthFocus: boolean;
  setSistemaHealthFocus: (focus: boolean) => void;
  /** US-109 — focus Recovery Center after inbox / Artículos navigation. */
  sistemaRecoveryFocus: boolean;
  setSistemaRecoveryFocus: (focus: boolean) => void;
  /** US-109 — select Recovery candidate by ID técnico when deep-linked. */
  selectedRecoveryCampaignId: string | null;
  setSelectedRecoveryCampaignId: (campaignId: string | null) => void;
  activeView: ConsoleView;
  setActiveView: (view: ConsoleView) => void;
  requestViewChange: (view: ConsoleView) => void;
  filters: FilterState;
  setFilters: (next: FilterState | ((prev: FilterState) => FilterState)) => void;
  resetFilters: () => void;
  showHiddenCritical: () => void;
  monthCursor: MonthCursor;
  setMonthCursor: (cursor: MonthCursor) => void;
  weekCursor: WeekCursor;
  setWeekCursor: (cursor: WeekCursor) => void;
  selectedDayKey: string | null;
  setSelectedDayKey: (dayKey: string | null) => void;
  /** US-111 — controlled SelectedDayAgenda open state. */
  dayAgendaOpen: boolean;
  openDayAgenda: (dayKey: string) => void;
  closeDayAgenda: () => void;
  selectedItemId: string | null;
  setSelectedItemId: (itemId: string | null) => void;
  eventModalItemId: string | null;
  eventModalEntry: "week" | "month";
  openEventModal: (itemId: string, entry?: "week" | "month") => void;
  closeEventModal: () => void;
  /** @deprecated US-040H — alias for eventModalItemId */
  interimDetailItemId: string | null;
  /** @deprecated US-040H — alias for eventModalEntry */
  interimEntry: "week" | "month";
  /** @deprecated US-040H — use openEventModal */
  openInterimDetail: (itemId: string, entry?: "week" | "month") => void;
  /** @deprecated US-040H — use closeEventModal */
  closeInterimDetail: () => void;
  dryRunDefault: boolean;
  setDryRunDefault: (value: boolean) => void;
  unsavedScheduleDraft: boolean;
  setUnsavedScheduleDraft: (value: boolean) => void;
  unsavedEditDraft: boolean;
  setUnsavedEditDraft: (value: boolean) => void;
  scheduleEditorTarget: ScheduleEditorTarget | null;
  openScheduleEditor: (target: ScheduleEditorTarget) => void;
  closeScheduleEditor: () => void;
  loading: boolean;
  /** Epoch ms of last successful coordinated refresh (manual or quiet). US-105. */
  lastScheduleRefreshAt: number | null;
  /** True while a quiet periodic refresh is in flight (no full-page loading). US-105. */
  quietRefreshInFlight: boolean;
  statusBanner: BannerState;
  actionBanner: BannerState;
  sessionBanner: BannerState;
  sessionState: SessionState;
  /** Operator email when AuthProvider exposes one (US-100). */
  operatorEmail: string | null;
  /** When true, session honesty copy uses Google OIDC phrasing (US-097 / US-100). */
  googleAuthEnabled: boolean;
  canRead: boolean;
  canMutate: boolean;
  setStatusBanner: (banner: BannerState) => void;
  setActionBanner: (banner: BannerState) => void;
  toasts: ToastItem[];
  pushToast: (toast: PushToastInput) => void;
  dismissToast: (id: string) => void;
  loadPending: (options?: { preserveActionBanner?: boolean }) => Promise<boolean>;
  loadScheduleVisibility: (options?: {
    preserveActionBanner?: boolean;
    year?: number;
    month?: number;
  }) => Promise<boolean>;
  loadScheduleForMonths: (
    months: MonthCursor[],
    options?: { preserveActionBanner?: boolean },
  ) => Promise<boolean>;
  refreshAll: (options?: {
    preserveActionBanner?: boolean;
    /** Quiet periodic tick — no full-page loading / no celebratory ok banner. US-105. */
    quiet?: boolean;
  }) => Promise<boolean>;
  navigateMetricFocus: (metric: MetricFocusKey) => void;
  filteredListItems: SupervisionItem[];
  filteredScheduleItems: ScheduleItem[];
  hiddenCriticalCount: number;
  operationalCounts: OperationalCounts;
  clearAuth: () => void;
  signIn: () => Promise<boolean>;
  client: SupervisionApiClient;
}

const SupervisionStoreContext = createContext<SupervisionStoreValue | null>(
  null,
);

function emptyBanner(): BannerState {
  return { kind: "", text: "" };
}

function sessionBannerFromState(
  state: SessionState,
  googleAuthEnabled = false,
): BannerState {
  return {
    kind: sessionBannerKind(state),
    text: sessionBannerText(state, { googleAuthEnabled }),
  };
}

function isPreservingAuthFailure(err: ApiError): boolean {
  return (
    err.kind === "unauthorized" ||
    err.kind === "forbidden" ||
    err.kind === "network" ||
    (err.kind === "http" &&
      err.httpStatus != null &&
      err.httpStatus >= 500)
  );
}

function itemMatchesMetric(item: ScheduleItem, metric: MetricFocusKey, nowMs: number): boolean {
  if (metric === "upcoming") {
    if (
      !item.scheduledAtUtc ||
      item.publicationState === "cancelled" ||
      item.publicationState === "completed" ||
      item.publicationState === "published"
    ) {
      return false;
    }
    return Date.parse(item.scheduledAtUtc) >= nowMs;
  }
  if (metric === "blocked") {
    return item.blocked || item.publicationState === "blocked";
  }
  if (metric === "dueSoon") {
    if (
      !item.scheduledAtUtc ||
      item.publicationState === "cancelled" ||
      item.publicationState === "completed" ||
      item.publicationState === "published"
    ) {
      return false;
    }
    const t = Date.parse(item.scheduledAtUtc);
    return t >= nowMs && t <= nowMs + 48 * 60 * 60 * 1000;
  }
  if (metric === "failed") {
    return item.critical || item.publicationState === "failed";
  }
  if (metric === "pending") {
    return item.publicationState === "pending";
  }
  if (metric === "deferred") {
    return item.publicationState === "deferred";
  }
  if (metric === "recentlyPublished") {
    return item.publicationState === "published" && item.linkedinApiPublished;
  }
  return false;
}

function normalizeWorkArea(area: WorkArea): WorkArea {
  return area === "linkedin" ? "calendario" : area;
}

export function SupervisionStoreProvider({
  children,
  client = apiClient,
  initialSessionState,
  initialWorkArea,
  initialArticleId,
  googleAuthEnabled = false,
}: {
  children: ReactNode;
  client?: SupervisionApiClient;
  initialSessionState?: SessionState;
  /** US-107 deep-link / restore override for default Inicio landing. */
  initialWorkArea?: WorkArea;
  /** US-108 deep-link — select Artículo by ID técnico after landing on Artículos. */
  initialArticleId?: string | null;
  /** When true, session banners use Google OIDC copy (US-097). */
  googleAuthEnabled?: boolean;
}) {
  const [snapshot, setSnapshot] = useState<SupervisionSnapshot | null>(null);
  const [scheduleSnapshot, setScheduleSnapshot] =
    useState<ScheduleSnapshot | null>(null);
  const [activeWorkArea, setActiveWorkAreaState] = useState<WorkArea>(
    initialWorkArea ? normalizeWorkArea(initialWorkArea) : "inicio",
  );
  const setActiveWorkArea = useCallback((area: WorkArea) => {
    setActiveWorkAreaState(normalizeWorkArea(area));
  }, []);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(
    initialArticleId ?? null,
  );
  const [articleNotFoundId, setArticleNotFoundId] = useState<string | null>(
    null,
  );
  const [selectedDraftId, setSelectedDraftId] = useState<string | null>(null);
  const [selectedBacklogItemId, setSelectedBacklogItemId] = useState<
    string | null
  >(null);
  const [sistemaHealthFocus, setSistemaHealthFocus] = useState(false);
  const [sistemaRecoveryFocus, setSistemaRecoveryFocus] = useState(false);
  const [selectedRecoveryCampaignId, setSelectedRecoveryCampaignId] = useState<
    string | null
  >(null);
  const [activeView, setActiveViewState] = useState<ConsoleView>("month");
  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [monthCursor, setMonthCursor] = useState<MonthCursor>(currentLocalMonth);
  const [weekCursor, setWeekCursor] = useState<WeekCursor>(currentLocalWeek);
  const [selectedDayKey, setSelectedDayKeyState] = useState<string | null>(null);
  const [dayAgendaOpen, setDayAgendaOpen] = useState(false);

  const setSelectedDayKey = useCallback((dayKey: string | null) => {
    setSelectedDayKeyState(dayKey);
    if (!dayKey) {
      setDayAgendaOpen(false);
    }
  }, []);

  const openDayAgenda = useCallback((dayKey: string) => {
    setSelectedDayKeyState(dayKey);
    setDayAgendaOpen(true);
  }, []);

  const closeDayAgenda = useCallback(() => {
    setDayAgendaOpen(false);
  }, []);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [eventModalItemId, setEventModalItemId] = useState<string | null>(null);
  const [eventModalEntry, setEventModalEntry] = useState<"week" | "month">(
    "week",
  );
  const [dryRunDefault, setDryRunDefault] = useState(true);
  const [unsavedScheduleDraft, setUnsavedScheduleDraft] = useState(false);
  const [unsavedEditDraft, setUnsavedEditDraft] = useState(false);
  const [scheduleEditorTarget, setScheduleEditorTarget] =
    useState<ScheduleEditorTarget | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastScheduleRefreshAt, setLastScheduleRefreshAt] = useState<
    number | null
  >(null);
  const [quietRefreshInFlight, setQuietRefreshInFlight] = useState(false);
  const [statusBanner, setStatusBanner] = useState<BannerState>(emptyBanner);
  const [actionBanner, setActionBanner] = useState<BannerState>(emptyBanner);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );
  const refreshInFlightRef = useRef(false);
  const unsavedEditDraftRef = useRef(false);
  const unsavedScheduleDraftRef = useRef(false);
  const [sessionState, setSessionState] = useState<SessionState>(
    () =>
      initialSessionState ??
      (client.hasCredential() ? "authenticated" : "anonymous"),
  );
  const [authEpoch, setAuthEpoch] = useState(0);
  const [operatorEmail, setOperatorEmail] = useState<string | null>(() =>
    client.getEmail(),
  );

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (input: PushToastInput) => {
      const id = newToastId();
      setToasts((prev) => {
        const next = [{ id, kind: input.kind, text: input.text }, ...prev];
        return next.slice(0, TOAST_MAX_VISIBLE);
      });
      const timer = setTimeout(() => {
        dismissToast(id);
      }, TOAST_AUTO_DISMISS_MS);
      toastTimersRef.current.set(id, timer);
    },
    [dismissToast],
  );

  useEffect(() => {
    return () => {
      for (const timer of toastTimersRef.current.values()) {
        clearTimeout(timer);
      }
      toastTimersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    unsavedEditDraftRef.current = unsavedEditDraft;
  }, [unsavedEditDraft]);

  useEffect(() => {
    unsavedScheduleDraftRef.current = unsavedScheduleDraft;
  }, [unsavedScheduleDraft]);

  // US-100: brief post-login toast after Google `?auth=ok` restore (once).
  useEffect(() => {
    if (sessionState !== "authenticated") {
      return;
    }
    if (!client.consumePostLoginSuccess()) {
      return;
    }
    setOperatorEmail(client.getEmail());
    pushToast({ kind: "ok", text: "Sesión iniciada" });
  }, [client, sessionState, pushToast]);

  const bumpAuth = useCallback(() => {
    setAuthEpoch((n) => n + 1);
    setOperatorEmail(client.getEmail());
  }, [client]);

  const applySessionFromError = useCallback((err: ApiError) => {
    const next = sessionStateFromApiError(err);
    if (next) {
      setSessionState(next);
    }
  }, []);

  const clearAuth = useCallback(() => {
    client.clearAuth();
    bumpAuth();
    setSessionState("anonymous");
    setOperatorEmail(null);
    setStatusBanner({
      kind: "info",
      text: "Sesión local cerrada. Inicia sesión de nuevo para cargar datos o aplicar cambios. El contexto visible y borradores no guardados se conservan hasta que los descartes.",
    });
  }, [client, bumpAuth]);

  const signIn = useCallback(async () => {
    const ok = await client.signIn();
    bumpAuth();
    const identity = client.getIdentityState();
    if (ok || identity === "authenticated") {
      setSessionState("authenticated");
      setOperatorEmail(client.getEmail());
      pushToast({ kind: "ok", text: "Sesión iniciada" });
      setStatusBanner({
        kind: "ok",
        text: googleAuthEnabled
          ? "Sesión iniciada con Google. Actualiza para recargar pendientes y calendario. Los borradores sin guardar siguen disponibles."
          : "Sesión iniciada. Actualiza para recargar pendientes y calendario. Los borradores sin guardar siguen disponibles.",
      });
      return true;
    }
    if (identity === "forbidden") {
      setSessionState("forbidden");
      setOperatorEmail(client.getEmail());
      setStatusBanner({
        kind: "warn",
        text:
          "Inicio de sesión rechazado: esta cuenta Google no está en la lista de operadores. " +
          "Las acciones siguen bloqueadas.",
      });
      return false;
    }
    setSessionState("anonymous");
    setOperatorEmail(null);
    setStatusBanner({
      kind: "warn",
      text: googleAuthEnabled
        ? "Redirección a Google iniciada o cancelada. La sesión aún no está iniciada."
        : "Inicio de sesión cancelado o credencial vacía. La sesión aún no está iniciada.",
    });
    return false;
  }, [client, bumpAuth, googleAuthEnabled, pushToast]);

  const setActiveView = useCallback((view: ConsoleView) => {
    setActiveViewState(view);
  }, []);

  const requestViewChange = useCallback(
    (view: ConsoleView) => {
      if (view === activeView) {
        return;
      }
      if (unsavedScheduleDraft) {
        const ok = window.confirm(
          "Tienes una programación sin guardar. ¿Cambiar de vista y descartarla?",
        );
        if (!ok) {
          return;
        }
        setUnsavedScheduleDraft(false);
        setScheduleEditorTarget(null);
      }
      setActiveViewState(view);
    },
    [activeView, unsavedScheduleDraft],
  );

  const openEventModal = useCallback(
    (itemId: string, entry: "week" | "month" = "week") => {
      setSelectedItemId(itemId);
      setEventModalItemId(itemId);
      setEventModalEntry(entry);
    },
    [],
  );

  const closeEventModal = useCallback(() => {
    setEventModalItemId(null);
    setUnsavedEditDraft(false);
  }, []);

  const openInterimDetail = openEventModal;
  const closeInterimDetail = closeEventModal;

  const openScheduleEditor = useCallback((target: ScheduleEditorTarget) => {
    setScheduleEditorTarget(target);
    setSelectedItemId(target.itemId);
  }, []);

  const closeScheduleEditor = useCallback(() => {
    setScheduleEditorTarget(null);
    setUnsavedScheduleDraft(false);
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(defaultFilters());
  }, []);

  const showHiddenCritical = useCallback(() => {
    setFilters((prev) => ({
      ...prev,
      channel: "all",
      campaignQuery: "",
      publicationStates: [],
      blockedOnly: false,
      dueSoonOnly: false,
    }));
  }, []);

  const loadPending = useCallback(
    async (options?: { preserveActionBanner?: boolean }) => {
      setLoading(true);
      try {
        const payload = await client.getPendingSupervision();
        const next = normalizePendingSupervision(payload);
        setSnapshot(next);
        bumpAuth();
        setSessionState("authenticated");
        if (next.status === "partial" || next.issues.length) {
          setStatusBanner({
            kind: "warn",
            text: "Partial read: some campaign, calendar, or draft data could not be fully aligned. Successful pending rows are still shown when available.",
          });
        } else {
          setStatusBanner({
            kind: "ok",
            text: "Read completed without data issues.",
          });
        }
        if (!options?.preserveActionBanner) {
          setActionBanner(emptyBanner());
        }
        return true;
      } catch (err) {
        const apiErr = err as ApiError;
        applySessionFromError(apiErr);
        bumpAuth();
        setStatusBanner({
          kind: "error",
          text: apiErr?.message || String(err),
        });
        if (!isPreservingAuthFailure(apiErr)) {
          setSnapshot(null);
        }
        return false;
      } finally {
        setLoading(false);
      }
    },
    [client, applySessionFromError, bumpAuth],
  );

  const loadScheduleForMonths = useCallback(
    async (
      months: MonthCursor[],
      options?: { preserveActionBanner?: boolean },
    ) => {
      if (months.length === 0) {
        return false;
      }
      setLoading(true);
      try {
        const payloads = await Promise.all(
          months.map((m) =>
            client.getScheduleVisibility({ year: m.year, month: m.month }),
          ),
        );
        const normalized = payloads.map(normalizeScheduleVisibility);
        const next =
          normalized.length === 1
            ? normalized[0]
            : mergeScheduleSnapshots(normalized[0], normalized.slice(1));
        setScheduleSnapshot(next);
        bumpAuth();
        setSessionState("authenticated");
        if (next.status === "partial" || next.issues.length) {
          setStatusBanner({
            kind: "warn",
            text: "Partial schedule read: calendar or campaign data may be incomplete. Available schedule items are still shown.",
          });
        } else if (!options?.preserveActionBanner) {
          setStatusBanner({
            kind: "ok",
            text: "Schedule visibility read completed without data issues.",
          });
        }
        if (!options?.preserveActionBanner) {
          setActionBanner(emptyBanner());
        }
        return true;
      } catch (err) {
        const apiErr = err as ApiError;
        applySessionFromError(apiErr);
        bumpAuth();
        setStatusBanner({
          kind: "error",
          text: apiErr?.message || String(err),
        });
        if (!isPreservingAuthFailure(apiErr)) {
          setScheduleSnapshot(null);
        }
        return false;
      } finally {
        setLoading(false);
      }
    },
    [client, applySessionFromError, bumpAuth],
  );

  const loadScheduleVisibility = useCallback(
    async (options?: {
      preserveActionBanner?: boolean;
      year?: number;
      month?: number;
    }) => {
      const year = options?.year ?? monthCursor.year;
      const month = options?.month ?? monthCursor.month;
      return loadScheduleForMonths(monthsCoveringLocalMonth({ year, month }), {
        preserveActionBanner: options?.preserveActionBanner,
      });
    },
    [monthCursor.month, monthCursor.year, loadScheduleForMonths],
  );

  const refreshAll = useCallback(
    async (options?: { preserveActionBanner?: boolean; quiet?: boolean }) => {
      const quiet = Boolean(options?.quiet);
      if (refreshInFlightRef.current) {
        return false;
      }
      refreshInFlightRef.current = true;
      if (quiet) {
        setQuietRefreshInFlight(true);
      } else {
        setLoading(true);
      }
      try {
        const months =
          activeView === "week"
            ? monthsCoveringWeek(weekCursor.weekStartKey)
            : monthsCoveringLocalMonth(monthCursor);
        const [pendingPayload, ...schedulePayloads] = await Promise.all([
          client.getPendingSupervision(),
          ...months.map((m) =>
            client.getScheduleVisibility({ year: m.year, month: m.month }),
          ),
        ]);
        const nextPending = normalizePendingSupervision(pendingPayload);
        const normalized = schedulePayloads.map(normalizeScheduleVisibility);
        const nextSchedule =
          normalized.length === 1
            ? normalized[0]
            : mergeScheduleSnapshots(normalized[0], normalized.slice(1));
        setSnapshot(nextPending);
        setScheduleSnapshot(nextSchedule);
        setLastScheduleRefreshAt(Date.now());
        bumpAuth();
        setSessionState("authenticated");
        const partial =
          nextPending.status === "partial" ||
          nextPending.issues.length > 0 ||
          nextSchedule.status === "partial" ||
          nextSchedule.issues.length > 0;
        if (partial) {
          setStatusBanner({
            kind: "warn",
            text: "Partial coordinated refresh: some pending or schedule data could not be fully aligned.",
          });
        } else if (!quiet) {
          setStatusBanner({
            kind: "ok",
            text: "Pending and schedule visibility refreshed.",
          });
        }
        if (!options?.preserveActionBanner) {
          setActionBanner(emptyBanner());
        }
        return true;
      } catch (err) {
        const apiErr = err as ApiError;
        applySessionFromError(apiErr);
        bumpAuth();
        setStatusBanner({
          kind: "error",
          text: apiErr?.message || String(err),
        });
        return false;
      } finally {
        refreshInFlightRef.current = false;
        if (quiet) {
          setQuietRefreshInFlight(false);
        } else {
          setLoading(false);
        }
      }
    },
    [
      client,
      activeView,
      weekCursor.weekStartKey,
      monthCursor,
      applySessionFromError,
      bumpAuth,
    ],
  );

  // US-105: periodic authenticated quiet refresh (reads only — not publish-due cron).
  useEffect(() => {
    if (sessionState !== "authenticated") {
      return;
    }
    const tick = () => {
      if (
        typeof document !== "undefined" &&
        document.visibilityState !== "visible"
      ) {
        return;
      }
      if (unsavedEditDraftRef.current || unsavedScheduleDraftRef.current) {
        return;
      }
      if (refreshInFlightRef.current) {
        return;
      }
      void refreshAll({ quiet: true, preserveActionBanner: true });
    };
    const id = setInterval(tick, SCHEDULE_PERIODIC_REFRESH_INTERVAL_MS);
    return () => clearInterval(id);
  }, [sessionState, refreshAll]);

  const filteredListItems = useMemo(() => {
    const items = snapshot?.items ?? [];
    const nowMs = Date.now();
    return items.filter((item) =>
      applyFilters([supervisionToFilterable(item)], filters, nowMs).length > 0,
    );
  }, [snapshot, filters]);

  const filteredScheduleItems = useMemo(() => {
    return applyFilters(scheduleSnapshot?.items ?? [], filters);
  }, [scheduleSnapshot, filters]);

  const navigateMetricFocus = useCallback(
    (metric: MetricFocusKey) => {
      // Design D4: reset focus flags then apply target; navigate Week/Month only.
      setFilters((prev) => {
        const cleared = {
          ...prev,
          blockedOnly: false,
          dueSoonOnly: false,
          publicationStates: [] as typeof prev.publicationStates,
        };
        if (metric === "blocked") {
          return { ...cleared, blockedOnly: true };
        }
        if (metric === "dueSoon") {
          return { ...cleared, dueSoonOnly: true };
        }
        if (metric === "failed") {
          return { ...cleared, publicationStates: ["failed"] };
        }
        if (metric === "pending") {
          return { ...cleared, publicationStates: ["pending"] };
        }
        if (metric === "deferred") {
          return { ...cleared, publicationStates: ["deferred"] };
        }
        if (metric === "recentlyPublished") {
          return { ...cleared, publicationStates: ["published"] };
        }
        return cleared;
      });

      const nowMs = Date.now();
      const universe = scheduleSnapshot?.items ?? [];
      const channelOk = (item: ScheduleItem) =>
        filters.channel === "all" || item.channel === filters.channel;
      const campaignOk = (item: ScheduleItem) => {
        const q = filters.campaignQuery.trim().toLowerCase();
        if (!q) {
          return true;
        }
        return (
          (item.campaignId ?? "").toLowerCase().includes(q) ||
          (item.title ?? "").toLowerCase().includes(q) ||
          (item.variantId ?? "").toLowerCase().includes(q)
        );
      };
      const matches = universe
        .filter(
          (item) =>
            channelOk(item) &&
            campaignOk(item) &&
            itemMatchesMetric(item, metric, nowMs),
        )
        .sort((a, b) =>
          (a.scheduledAtUtc ?? "").localeCompare(b.scheduledAtUtc ?? ""),
        );

      if (matches.length === 0) {
        return;
      }

      const next = matches[0];
      const dayKey = localDayKey(next.scheduledAtUtc);
      if (!dayKey) {
        return;
      }

      if (activeView === "month") {
        setMonthCursor(monthCursorFromDayKey(dayKey));
        openDayAgenda(dayKey);
      } else {
        setWeekCursor({ weekStartKey: sundayLocalWeekStart(dayKey) });
        setMonthCursor(monthCursorFromDayKey(dayKey));
        setSelectedDayKey(dayKey);
      }
      setSelectedItemId(next.itemId);
    },
    [scheduleSnapshot, filters.channel, filters.campaignQuery, activeView, openDayAgenda, setSelectedDayKey],
  );

  const hiddenCriticalCount = useMemo(() => {
    const scheduleAll = scheduleSnapshot?.items ?? [];
    const listAsSchedule = (snapshot?.items ?? []).map(supervisionToFilterable);
    const universe = scheduleAll.length > 0 ? scheduleAll : listAsSchedule;
    const visible =
      scheduleAll.length > 0
        ? filteredScheduleItems
        : filteredListItems.map(supervisionToFilterable);
    return countHiddenCritical(universe, visible);
  }, [
    scheduleSnapshot,
    snapshot,
    filteredScheduleItems,
    filteredListItems,
  ]);

  const operationalCounts = useMemo(() => {
    if (!snapshot && !scheduleSnapshot) {
      return emptyOperationalCounts();
    }
    const filteredUniverse = mergeCountUniverse(
      filteredScheduleItems,
      filteredListItems.map(supervisionToFilterable),
    );
    return deriveOperationalCounts(filteredUniverse, {
      integrationFailureCount: snapshot?.integrationFailures.length ?? 0,
    });
  }, [snapshot, scheduleSnapshot, filteredScheduleItems, filteredListItems]);

  const caps = useMemo(
    () =>
      effectiveCapabilities(
        client.canRead(),
        client.canMutate(),
        sessionState,
      ),
    [client, sessionState, authEpoch],
  );

  const sessionBanner = useMemo(
    () => sessionBannerFromState(sessionState, googleAuthEnabled),
    [sessionState, googleAuthEnabled],
  );

  const value = useMemo(
    () => ({
      snapshot,
      scheduleSnapshot,
      activeWorkArea,
      setActiveWorkArea,
      selectedArticleId,
      setSelectedArticleId,
      articleNotFoundId,
      setArticleNotFoundId,
      selectedDraftId,
      setSelectedDraftId,
      selectedBacklogItemId,
      setSelectedBacklogItemId,
      sistemaHealthFocus,
      setSistemaHealthFocus,
      sistemaRecoveryFocus,
      setSistemaRecoveryFocus,
      selectedRecoveryCampaignId,
      setSelectedRecoveryCampaignId,
      activeView,
      setActiveView,
      requestViewChange,
      filters,
      setFilters,
      resetFilters,
      showHiddenCritical,
      monthCursor,
      setMonthCursor,
      weekCursor,
      setWeekCursor,
      selectedDayKey,
      setSelectedDayKey,
      dayAgendaOpen,
      openDayAgenda,
      closeDayAgenda,
      selectedItemId,
      setSelectedItemId,
      eventModalItemId,
      eventModalEntry,
      openEventModal,
      closeEventModal,
      interimDetailItemId: eventModalItemId,
      interimEntry: eventModalEntry,
      openInterimDetail,
      closeInterimDetail,
      dryRunDefault,
      setDryRunDefault,
      unsavedScheduleDraft,
      setUnsavedScheduleDraft,
      unsavedEditDraft,
      setUnsavedEditDraft,
      scheduleEditorTarget,
      openScheduleEditor,
      closeScheduleEditor,
      loading,
      lastScheduleRefreshAt,
      quietRefreshInFlight,
      statusBanner,
      actionBanner,
      sessionBanner,
      sessionState,
      operatorEmail,
      googleAuthEnabled,
      canRead: caps.canRead,
      canMutate: caps.canMutate,
      setStatusBanner,
      setActionBanner,
      toasts,
      pushToast,
      dismissToast,
      loadPending,
      loadScheduleVisibility,
      loadScheduleForMonths,
      refreshAll,
      navigateMetricFocus,
      filteredListItems,
      filteredScheduleItems,
      hiddenCriticalCount,
      operationalCounts,
      clearAuth,
      signIn,
      client,
    }),
    [
      snapshot,
      scheduleSnapshot,
      activeWorkArea,
      setActiveWorkArea,
      selectedArticleId,
      articleNotFoundId,
      selectedDraftId,
      selectedBacklogItemId,
      sistemaHealthFocus,
      sistemaRecoveryFocus,
      selectedRecoveryCampaignId,
      activeView,
      setActiveView,
      requestViewChange,
      filters,
      resetFilters,
      showHiddenCritical,
      monthCursor,
      weekCursor,
      selectedDayKey,
      dayAgendaOpen,
      openDayAgenda,
      closeDayAgenda,
      selectedItemId,
      eventModalItemId,
      eventModalEntry,
      openEventModal,
      closeEventModal,
      openInterimDetail,
      closeInterimDetail,
      dryRunDefault,
      unsavedScheduleDraft,
      unsavedEditDraft,
      scheduleEditorTarget,
      openScheduleEditor,
      closeScheduleEditor,
      loading,
      lastScheduleRefreshAt,
      quietRefreshInFlight,
      statusBanner,
      actionBanner,
      sessionBanner,
      sessionState,
      operatorEmail,
      googleAuthEnabled,
      caps.canRead,
      caps.canMutate,
      toasts,
      pushToast,
      dismissToast,
      loadPending,
      loadScheduleVisibility,
      loadScheduleForMonths,
      refreshAll,
      navigateMetricFocus,
      filteredListItems,
      filteredScheduleItems,
      hiddenCriticalCount,
      operationalCounts,
      clearAuth,
      signIn,
      client,
    ],
  );

  return (
    <SupervisionStoreContext.Provider value={value}>
      {children}
    </SupervisionStoreContext.Provider>
  );
}

export function useSupervisionStore(): SupervisionStoreValue {
  const ctx = useContext(SupervisionStoreContext);
  if (!ctx) {
    throw new Error("useSupervisionStore must be used within SupervisionStoreProvider");
  }
  return ctx;
}
