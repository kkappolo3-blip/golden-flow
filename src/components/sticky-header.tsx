import { useBudget } from "@/lib/budget-store";
import { formatIDR, monthName, buildReportWA } from "@/lib/budget";
import { Share2, Save, Copy, Check, Cloud, CloudOff, Loader2 } from "lucide-react";
import { useState } from "react";

export function StickyHeader() {
  const { state, result, saveSimulation, syncCode, syncStatus, lastSyncedAt } = useBudget();
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const onShare = () => {
    const txt = buildReportWA(state.period, state.incomes, state.bills, result);
    const url = `https://wa.me/?text=${encodeURIComponent(txt)}`;
    window.open(url, "_blank");
  };
  const onSave = () => {
    saveSimulation(`${monthName(state.period.month)} ${state.period.year}`);
    setSavedAt(new Date().toLocaleTimeString("id-ID"));
    setTimeout(() => setSavedAt(null), 2500);
  };
  const onCopyCode = async () => {
    await navigator.clipboard.writeText(syncCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const statusColor = result.status === "darurat" ? "text-destructive" : result.status === "waspada" ? "text-warning" : "text-success";

  const syncLabel =
    syncStatus === "syncing" ? "Menyimpan…" :
    syncStatus === "synced" ? (lastSyncedAt ? `Tersinkron ${new Date(lastSyncedAt).toLocaleTimeString("id-ID")}` : "Tersinkron") :
    syncStatus === "offline" ? "Offline" :
    syncStatus === "error" ? "Gagal sinkron" : "Lokal";
  const SyncIcon = syncStatus === "syncing" ? Loader2 : syncStatus === "synced" ? Cloud : CloudOff;
  const syncColor = syncStatus === "synced" ? "text-success" : syncStatus === "syncing" ? "text-gold" : "text-muted-foreground";

  return (
    <div className="sticky top-0 lg:top-0 z-10 -mx-4 lg:-mx-8 px-4 lg:px-8 py-4 backdrop-blur-xl bg-background/70 border-b border-border/50 mb-6">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="font-serif text-2xl lg:text-3xl text-gold font-semibold">
              {monthName(state.period.month)} {state.period.year}
            </h1>
            <p className={`text-xs uppercase tracking-widest font-medium ${statusColor}`}>
              Status: {result.status}
              {result.ratio > 0.7 && " 🚨"}
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={onSave} className="px-3 py-2 rounded-lg glass-card text-sm flex items-center gap-2 hover:bg-accent/50">
              <Save className="w-4 h-4" /> {savedAt ? `Tersimpan ${savedAt}` : "Simpan"}
            </button>
            <button onClick={onShare} className="btn-gold px-4 py-2 rounded-lg text-sm flex items-center gap-2">
              <Share2 className="w-4 h-4" /> Share WA
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
          <button
            onClick={onCopyCode}
            title="Klik untuk salin kode"
            className="glass-card-gold px-3 py-1.5 rounded-lg flex items-center gap-2 hover:opacity-90"
          >
            <span className="text-muted-foreground">🔑 Kode Sinkron:</span>
            <span className="font-mono font-bold text-gold tracking-wider">{syncCode}</span>
            {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5 opacity-60" />}
          </button>
          <div className={`flex items-center gap-1.5 ${syncColor}`}>
            <SyncIcon className={`w-3.5 h-3.5 ${syncStatus === "syncing" ? "animate-spin" : ""}`} />
            <span>{syncLabel}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
          <Metric label="Pemasukan" value={formatIDR(result.totalIncome)} />
          <Metric label="Tagihan" value={formatIDR(result.totalBills)} accent="destructive" />
          <Metric label="Harian" value={formatIDR(result.dailyBudget)} accent="gold" />
          <Metric label="Rasio" value={`${(result.ratio*100).toFixed(1)}%`} accent={result.ratio>0.7?"destructive":"default"} />
          <Metric label="Bisa Nabung" value={formatIDR(Math.max(0, result.canSave))} accent="success" />
          <Metric label="Talangan" value={formatIDR(result.talangan)} accent={result.talangan>0?"warning":"default"} />
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value, accent = "default" }: { label: string; value: string; accent?: "default"|"gold"|"destructive"|"success"|"warning" }) {
  const colorClass = {
    default: "text-foreground",
    gold: "text-gold",
    destructive: "text-destructive",
    success: "text-success",
    warning: "text-warning",
  }[accent];
  return (
    <div className="glass-card px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`text-sm font-semibold ${colorClass} truncate`}>{value}</div>
    </div>
  );
}
