import { AppShell } from "./components/AppShell";
import { EventModal } from "./components/EventModal";
import { MonthCalendarView } from "./components/MonthCalendarView";
import { WeekView } from "./components/WeekView";
import {
  SupervisionStoreProvider,
  useSupervisionStore,
} from "./models/store";
import type { SupervisionApiClient } from "./api/client";
import type { DeploymentEnvironment } from "./config/operatorUiConfig";

function ConsoleBody() {
  const { activeView } = useSupervisionStore();
  return (
    <>
      <EventModal />
      {activeView === "month" ? <MonthCalendarView /> : <WeekView />}
    </>
  );
}

export default function App({
  client,
  deploymentEnvironment,
  initialSessionState,
  initialWorkArea,
  initialArticleId,
  googleAuthEnabled = false,
}: {
  client?: SupervisionApiClient;
  /** Set when separated UI↔API pairing succeeds (US-094). */
  deploymentEnvironment?: DeploymentEnvironment;
  initialSessionState?: import("./api/session").SessionState;
  /** US-107 deep link / restore — defaults to Inicio when omitted. */
  initialWorkArea?: import("./models/workArea").WorkArea;
  /** US-108 deep link — Artículo ID técnico when opening Artículos. */
  initialArticleId?: string | null;
  googleAuthEnabled?: boolean;
} = {}) {
  return (
    <SupervisionStoreProvider
      client={client}
      initialSessionState={initialSessionState}
      initialWorkArea={initialWorkArea}
      initialArticleId={initialArticleId}
      googleAuthEnabled={googleAuthEnabled}
    >
      <AppShell deploymentEnvironment={deploymentEnvironment}>
        <ConsoleBody />
      </AppShell>
    </SupervisionStoreProvider>
  );
}
