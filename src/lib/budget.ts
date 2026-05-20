// Core budget logic, types, storage, formatting
export type IncomeSource = {
  id: string;
  name: string;
  amount: number;
  payDate: string; // ISO YYYY-MM-DD — tanggal cair
};

export type Bill = {
  id: string;
  name: string;
  amount: number;          // "once" → total; "range" → nominal per hari
  dueDay: number;          // 1-31 (untuk "once"); untuk "range" diisi = startDay (legacy compat)
  kind?: "once" | "range"; // default "once"
  startDay?: number;       // 1-31 (untuk "range")
  endDay?: number;         // 1-31 (untuk "range")
};

export type Period = {
  month: number; // 1-12
  year: number;
};

export type DailyRow = {
  date: string; // ISO
  day: number;
  dailyBudget: number;
  bills: Bill[];
  billsTotal: number;
  total: number; // dailyBudget - billsTotal
  incomeIn: number; // pemasukan cair hari itu
  cumulative: number;
};

export type Simulation = {
  id: string;
  savedAt: string;
  label: string;
  period: Period;
  incomes: IncomeSource[];
  bills: Bill[];
  templateBills?: Bill[];
};

// ===== Storage =====
const KEY = {
  state: "asg_state_v1",
  history: "asg_history_v1",
  templates: "asg_templates_v1",
};

// Migrate legacy keys if present
function migrateLegacy() {
  if (typeof localStorage === "undefined") return;
  const legacyKeys = ["budget_state", "gibikey_state", "budget_state_v1"];
  for (const k of legacyKeys) {
    const v = localStorage.getItem(k);
    if (v && !localStorage.getItem(KEY.state)) {
      try {
        const parsed = JSON.parse(v);
        // Old multi-plan structure → consolidate
        if (Array.isArray(parsed.incomes)) {
          parsed.incomes = parsed.incomes.map((inc: any) => {
            if (inc.plans && Array.isArray(inc.plans)) {
              const total = inc.plans.reduce((s: number, p: any) => s + (p.amount || 0), 0);
              const firstDay = inc.plans[0]?.startDate || `${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,"0")}-01`;
              return { id: inc.id, name: inc.name, amount: total, payDate: firstDay };
            }
            return inc;
          });
        }
        localStorage.setItem(KEY.state, JSON.stringify(parsed));
        localStorage.removeItem(k);
      } catch {}
    }
  }
}

export function loadState<T>(fallback: T): T {
  if (typeof localStorage === "undefined") return fallback;
  migrateLegacy();
  const v = localStorage.getItem(KEY.state);
  if (!v) return fallback;
  try { return { ...fallback, ...JSON.parse(v) }; } catch { return fallback; }
}

export function saveState(state: unknown) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(KEY.state, JSON.stringify(state));
}

export function loadHistory(): Simulation[] {
  if (typeof localStorage === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(KEY.history) || "[]"); } catch { return []; }
}

export function saveHistory(h: Simulation[]) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(KEY.history, JSON.stringify(h));
}

export function loadTemplates(): Bill[] {
  if (typeof localStorage === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(KEY.templates) || "[]"); } catch { return []; }
}

export function saveTemplates(t: Bill[]) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(KEY.templates, JSON.stringify(t));
}

// ===== Helpers =====
export function uid() { return Math.random().toString(36).slice(2, 10); }

export function daysInMonth(y: number, m: number) {
  return new Date(y, m, 0).getDate();
}

export function formatIDR(n: number) {
  return "Rp " + Math.round(n).toLocaleString("id-ID");
}

export function formatDateID(iso: string) {
  const months = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
  const monthsFull = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  const d = new Date(iso + "T00:00:00");
  return `${d.getDate()} ${monthsFull[d.getMonth()]} ${d.getFullYear()}`;
}

export function shortDateID(iso: string) {
  const months = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
  const d = new Date(iso + "T00:00:00");
  return `${d.getDate()} ${months[d.getMonth()]}`;
}

export function monthName(m: number) {
  return ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"][m-1];
}

// ===== Core compute =====
export type ComputeResult = {
  rows: DailyRow[];
  totalIncome: number;
  totalBills: number;
  dailyBudget: number;
  ratio: number;
  hardestDay: DailyRow | null;
  biggestBill: Bill | null;
  safeDays: number;
  canSave: number;
  talangan: number;
  lowestBalanceDay: DailyRow | null;
  status: "aman" | "waspada" | "darurat";
};

// Helper: tentukan kontribusi sebuah bill di bulan tsb
export function billActiveDays(b: Bill, N: number): number[] {
  if (b.kind === "range" && b.startDay && b.endDay) {
    const s = Math.max(1, Math.min(N, b.startDay));
    const e = Math.max(1, Math.min(N, b.endDay));
    const lo = Math.min(s, e), hi = Math.max(s, e);
    const days: number[] = [];
    for (let d = lo; d <= hi; d++) days.push(d);
    return days;
  }
  return [Math.max(1, Math.min(N, b.dueDay || 1))];
}

export function billMonthlyTotal(b: Bill, N: number): number {
  return (b.amount || 0) * billActiveDays(b, N).length;
}

export function compute(period: Period, incomes: IncomeSource[], bills: Bill[]): ComputeResult {
  const N = daysInMonth(period.year, period.month);
  const totalIncome = incomes.reduce((s, i) => s + (i.amount || 0), 0);
  const totalBills = bills.reduce((s, b) => s + billMonthlyTotal(b, N), 0);

  // Pre-compute bills per hari
  const billsByDay: Bill[][] = Array.from({ length: N + 1 }, () => []);
  bills.forEach(b => {
    billActiveDays(b, N).forEach(d => billsByDay[d].push(b));
  });

  let dailyBudget = 0;
  if (totalIncome > totalBills) {
    dailyBudget = Math.floor((totalIncome - totalBills) / N / 10000) * 10000;
  }

  const rows: DailyRow[] = [];
  let cumulative = 0;
  for (let d = 1; d <= N; d++) {
    const iso = `${period.year}-${String(period.month).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    const dayBills = billsByDay[d];
    const billsTotal = dayBills.reduce((s, b) => s + b.amount, 0);
    const incomeIn = incomes
      .filter(i => i.payDate === iso)
      .reduce((s, i) => s + i.amount, 0);
    cumulative += incomeIn - billsTotal - dailyBudget;
    rows.push({
      date: iso, day: d, dailyBudget,
      bills: dayBills, billsTotal,
      total: dailyBudget - billsTotal,
      incomeIn, cumulative,
    });
  }

  const hardestDay = rows.reduce<DailyRow | null>((best, r) =>
    !best || r.billsTotal > best.billsTotal ? r : best, null);
  const biggestBill = bills.reduce<Bill | null>((best, b) =>
    !best || billMonthlyTotal(b, N) > billMonthlyTotal(best, N) ? b : best, null);
  const ratio = totalIncome > 0 ? totalBills / totalIncome : 0;
  const safeDays = rows.filter(r => r.total > 0).length;
  const canSave = totalIncome - totalBills - dailyBudget * N;

  const lowestBalanceDay = rows.reduce<DailyRow | null>((low, r) =>
    !low || r.cumulative < low.cumulative ? r : low, null);
  const talangan = lowestBalanceDay && lowestBalanceDay.cumulative < 0
    ? Math.abs(lowestBalanceDay.cumulative) : 0;

  let status: "aman" | "waspada" | "darurat" = "aman";
  if (ratio > 0.7) status = "darurat";
  else if (ratio > 0.5) status = "waspada";

  return {
    rows, totalIncome, totalBills, dailyBudget, ratio,
    hardestDay, biggestBill, safeDays, canSave, talangan,
    lowestBalanceDay, status,
  };
}

// ===== Report formatters =====
export function buildReportWA(period: Period, incomes: IncomeSource[], bills: Bill[], r: ComputeResult): string {
  const sep = "━━━━━━━━━━━━━━━";
  const lines: string[] = [];
  lines.push("💎 *LAPORAN KEUANGAN BULANAN*");
  lines.push("_by Gibikey Studio_");
  lines.push(sep);
  lines.push(`📅 *Periode:* _${monthName(period.month)} ${period.year}_`);
  lines.push("");
  lines.push("💰 *SUMBER PEMASUKAN*");
  incomes.forEach(i => lines.push(`• ${i.name} — *${formatIDR(i.amount)}* _(cair ${formatDateID(i.payDate)})_`));
  lines.push(`Total: *${formatIDR(r.totalIncome)}*`);
  lines.push("");
  lines.push("🧾 *TAGIHAN*");
  const Ndays = daysInMonth(period.year, period.month);
  bills.forEach(b => {
    if (b.kind === "range" && b.startDay && b.endDay) {
      const days = billActiveDays(b, Ndays);
      lines.push(`• ${b.name} — *${formatIDR(b.amount)}/hari* _(tgl ${b.startDay}–${b.endDay}, total ${formatIDR(b.amount * days.length)})_`);
    } else {
      lines.push(`• ${b.name} — *${formatIDR(b.amount)}* _(tgl ${b.dueDay})_`);
    }
  });
  lines.push(`Total: *${formatIDR(r.totalBills)}*`);
  lines.push("");
  lines.push("📊 *RINGKASAN*");
  lines.push(`• Jatah harian: *${formatIDR(r.dailyBudget)}*`);
  lines.push(`• Rasio tagihan: *${(r.ratio*100).toFixed(1)}%*`);
  lines.push(`• Bisa nabung: *${formatIDR(Math.max(0, r.canSave))}*`);
  lines.push(`• Dana talangan: *${formatIDR(r.talangan)}*`);
  lines.push(`• Status: *${r.status.toUpperCase()}*`);
  lines.push("");
  lines.push("🔥 *INSIGHT*");
  if (r.hardestDay) lines.push(`• Hari terberat: _tgl ${r.hardestDay.day}_ — ${formatIDR(r.hardestDay.billsTotal)}`);
  if (r.biggestBill) lines.push(`• Tagihan terbesar: _${r.biggestBill.name}_ — ${formatIDR(billMonthlyTotal(r.biggestBill, Ndays))}`);
  lines.push(`• Hari aman: *${r.safeDays}* dari ${r.rows.length}`);
  if (r.ratio > 0.7) lines.push("🚨 _Rasio tagihan >70% — kondisi darurat!_");
  lines.push("");
  lines.push("📆 *RINCIAN HARIAN*");
  r.rows.forEach(row => {
    const billStr = row.bills.length ? ` 🧾 ${row.bills.map(b => `${b.name} ${formatIDR(b.amount)}`).join(", ")}` : "";
    lines.push(`Tgl ${row.day}: ${formatIDR(row.dailyBudget)}${billStr} = *${formatIDR(row.total)}*`);
  });
  lines.push("");
  lines.push(sep);
  lines.push("_Dibuat dengan Gibikey Studio 💎_");
  return lines.join("\n");
}

export function buildCSV(r: ComputeResult): string {
  const head = "Tanggal,Harian,Tagihan,Nominal Tagihan,Total\n";
  const body = r.rows.map(row =>
    `${row.date},${row.dailyBudget},"${row.bills.map(b => b.name).join("; ")}",${row.billsTotal},${row.total}`
  ).join("\n");
  return head + body;
}

export function downloadCSV(name: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
