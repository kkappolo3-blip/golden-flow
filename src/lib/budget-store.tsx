import { createContext, useContext, useEffect, useMemo, useRef, useState, ReactNode } from "react";
import {
  IncomeSource, Bill, Period, Simulation,
  loadState, saveState, loadHistory, saveHistory, loadTemplates, saveTemplates,
  compute, uid,
} from "./budget";
import { pullSync, pushSync } from "./sync.functions";

type State = {
  period: Period;
  incomes: IncomeSource[];
  bills: Bill[];
};

const now = new Date();
const defaultState: State = {
  period: { month: now.getMonth() + 1, year: now.getFullYear() },
  incomes: [
    { id: uid(), name: "Gaji", amount: 5000000, payDate: `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-01` },
  ],
  bills: [
    { id: uid(), name: "Listrik", amount: 300000, dueDay: 5 },
    { id: uid(), name: "Internet", amount: 350000, dueDay: 10 },
  ],
};

export type SyncStatus = "idle" | "syncing" | "synced" | "error" | "offline";

type Ctx = {
  state: State;
  setPeriod: (p: Period) => void;
  setIncomes: (xs: IncomeSource[]) => void;
  setBills: (xs: Bill[]) => void;
  templates: Bill[];
  setTemplates: (xs: Bill[]) => void;
  history: Simulation[];
  saveSimulation: (label: string) => void;
  loadSimulation: (id: string) => void;
  removeSimulation: (id: string) => void;
  result: ReturnType<typeof compute>;
  syncStatus: SyncStatus;
  syncCode: string;
  lastSyncedAt: string | null;
};

const BudgetCtx = createContext<Ctx | null>(null);
const SYNC_CODE = "qwerty2026";

export function BudgetProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(defaultState);
  const [templates, setTemplatesState] = useState<Bill[]>([]);
  const [history, setHistory] = useState<Simulation[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipNextPush = useRef(false);

  // Hydrate: localStorage first (instant), then pull from cloud (override if newer/exists)
  useEffect(() => {
    const localState = loadState(defaultState);
    const localTemplates = loadTemplates();
    const localHistory = loadHistory();
    setState(localState);
    setTemplatesState(localTemplates);
    setHistory(localHistory);
    setHydrated(true);

    setSyncStatus("syncing");
    pullSync()
      .then((res) => {
        if (res && res.json) {
          try {
            const cloud = JSON.parse(res.json) as Partial<{
              state: State; templates: Bill[]; history: Simulation[];
            }>;
            skipNextPush.current = true;
            if (cloud.state) setState(cloud.state);
            if (cloud.templates) setTemplatesState(cloud.templates);
            if (cloud.history) setHistory(cloud.history);
            setLastSyncedAt(res.updatedAt);
          } catch (e) {
            console.error("Failed to parse cloud snapshot", e);
          }
        }
        setSyncStatus("synced");
      })
      .catch((e) => {
        console.error("pullSync failed", e);
        setSyncStatus("offline");
      });
  }, []);

  // Persist to localStorage
  useEffect(() => { if (hydrated) saveState(state); }, [state, hydrated]);
  useEffect(() => { if (hydrated) saveTemplates(templates); }, [templates, hydrated]);
  useEffect(() => { if (hydrated) saveHistory(history); }, [history, hydrated]);

  // Debounced cloud push
  useEffect(() => {
    if (!hydrated) return;
    if (skipNextPush.current) {
      skipNextPush.current = false;
      return;
    }
    if (pushTimer.current) clearTimeout(pushTimer.current);
    setSyncStatus("syncing");
    pushTimer.current = setTimeout(() => {
      const json = JSON.stringify({ state, templates, history });
      pushSync({ data: { json } })
        .then((res) => {
          setLastSyncedAt(res.updatedAt);
          setSyncStatus("synced");
        })
        .catch((e) => {
          console.error("pushSync failed", e);
          setSyncStatus("offline");
        });
    }, 1200);
    return () => { if (pushTimer.current) clearTimeout(pushTimer.current); };
  }, [state, templates, history, hydrated]);

  const result = useMemo(
    () => compute(state.period, state.incomes, state.bills),
    [state]
  );

  const ctx: Ctx = {
    state,
    setPeriod: (period) => setState(s => ({ ...s, period })),
    setIncomes: (incomes) => setState(s => ({ ...s, incomes })),
    setBills: (bills) => setState(s => ({ ...s, bills })),
    templates,
    setTemplates: setTemplatesState,
    history,
    saveSimulation: (label) => {
      const sim: Simulation = {
        id: uid(),
        savedAt: new Date().toISOString(),
        label: label || `Simulasi ${new Date().toLocaleString("id-ID")}`,
        period: state.period,
        incomes: state.incomes,
        bills: state.bills,
      };
      setHistory(h => [sim, ...h]);
    },
    loadSimulation: (id) => {
      const sim = history.find(s => s.id === id);
      if (sim) setState({ period: sim.period, incomes: sim.incomes, bills: sim.bills });
    },
    removeSimulation: (id) => setHistory(h => h.filter(s => s.id !== id)),
    result,
    syncStatus,
    syncCode: SYNC_CODE,
    lastSyncedAt,
  };

  return <BudgetCtx.Provider value={ctx}>{children}</BudgetCtx.Provider>;
}

export function useBudget() {
  const c = useContext(BudgetCtx);
  if (!c) throw new Error("useBudget must be used within BudgetProvider");
  return c;
}
