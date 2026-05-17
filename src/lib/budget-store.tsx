import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import {
  IncomeSource, Bill, Period, Simulation,
  loadState, saveState, loadHistory, saveHistory, loadTemplates, saveTemplates,
  compute, uid,
} from "./budget";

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
};

const BudgetCtx = createContext<Ctx | null>(null);

export function BudgetProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(defaultState);
  const [templates, setTemplatesState] = useState<Bill[]>([]);
  const [history, setHistory] = useState<Simulation[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(loadState(defaultState));
    setTemplatesState(loadTemplates());
    setHistory(loadHistory());
    setHydrated(true);
  }, []);

  useEffect(() => { if (hydrated) saveState(state); }, [state, hydrated]);
  useEffect(() => { if (hydrated) saveTemplates(templates); }, [templates, hydrated]);
  useEffect(() => { if (hydrated) saveHistory(history); }, [history, hydrated]);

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
  };

  return <BudgetCtx.Provider value={ctx}>{children}</BudgetCtx.Provider>;
}

export function useBudget() {
  const c = useContext(BudgetCtx);
  if (!c) throw new Error("useBudget must be used within BudgetProvider");
  return c;
}
