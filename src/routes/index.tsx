import { createFileRoute, Link } from "@tanstack/react-router";
import { useBudget } from "@/lib/budget-store";
import { StickyHeader } from "@/components/sticky-header";
import { formatIDR, shortDateID, billMonthlyTotal, daysInMonth } from "@/lib/budget";
import { AlertTriangle, TrendingUp, Calendar, Wallet, PiggyBank, ShieldAlert, Award, History as HistoryIcon } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard · Gibikey Studio" },
      { name: "description", content: "Ringkasan anggaran bulanan dengan insight pintar." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { state, result, history } = useBudget();
  const steps = [
    "Buka halaman Simulasi untuk atur periode, sumber pemasukan & tagihan.",
    "Lihat Grafik untuk pola harian — bar emas menandai hari tagihan.",
    "Cek Rincian harian untuk detail setiap tanggal.",
    "Buka Kalender untuk visualisasi bulanan.",
    "Bagikan Laporan ke WhatsApp atau export CSV.",
  ];

  return (
    <div>
      <StickyHeader />

      <section className="glass-card p-5 mb-6">
        <h2 className="font-serif text-xl mb-3">Petunjuk Penggunaan</h2>
        <ol className="space-y-1.5 text-sm text-foreground/80">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="text-gold font-serif font-semibold w-5">{i+1}.</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <InsightCard
          icon={<AlertTriangle className="w-5 h-5" />}
          title="Hari Terberat"
          value={result.hardestDay && result.hardestDay.billsTotal > 0
            ? `Tgl ${result.hardestDay.day} — ${formatIDR(result.hardestDay.billsTotal)}`
            : "Tidak ada tagihan"}
          tone={result.hardestDay && result.hardestDay.billsTotal > 0 ? "warning" : "default"}
        />
        <InsightCard
          icon={<Award className="w-5 h-5" />}
          title="Tagihan Terbesar"
          value={result.biggestBill
            ? `${result.biggestBill.name} — ${formatIDR(billMonthlyTotal(result.biggestBill, daysInMonth(state.period.year, state.period.month)))}`
            : "Belum ada tagihan"}
          tone="default"
        />
        <InsightCard
          icon={<TrendingUp className="w-5 h-5" />}
          title="Rasio Tagihan vs Pemasukan"
          value={`${(result.ratio*100).toFixed(1)}%`}
          sub={result.ratio > 0.7 ? "🚨 DARURAT — kurangi tagihan!" : result.ratio > 0.5 ? "⚠️ Waspada, sudah >50%" : "✓ Sehat, di bawah 50%"}
          tone={result.ratio > 0.7 ? "destructive" : result.ratio > 0.5 ? "warning" : "success"}
        />
        <InsightCard
          icon={<Calendar className="w-5 h-5" />}
          title="Hari Aman"
          value={`${result.safeDays} dari ${result.rows.length} hari`}
          sub="hari dengan saldo positif setelah tagihan"
          tone="success"
        />
        <InsightCard
          icon={<PiggyBank className="w-5 h-5" />}
          title="Potensi Tabungan"
          value={formatIDR(Math.max(0, result.canSave))}
          sub="sisa setelah jatah harian dipenuhi"
          tone="success"
        />
        <InsightCard
          icon={<ShieldAlert className="w-5 h-5" />}
          title="Dana Talangan Dibutuhkan"
          value={formatIDR(result.talangan)}
          sub={result.lowestBalanceDay && result.talangan > 0
            ? `Saldo terendah tgl ${result.lowestBalanceDay.day}`
            : "Cashflow aman tanpa talangan"}
          tone={result.talangan > 0 ? "warning" : "success"}
        />
        <InsightCard
          icon={<Wallet className="w-5 h-5" />}
          title="Jatah Harian (kelipatan 10rb)"
          value={formatIDR(result.dailyBudget)}
          sub={`berlaku ${result.rows.length} hari · Mode Gabung Total`}
          tone="gold"
        />
      </section>

      <section className="glass-card-gold p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-serif text-xl flex items-center gap-2"><HistoryIcon className="w-5 h-5 text-gold" /> Riwayat Terakhir</h2>
          <Link to="/riwayat" className="text-xs text-gold hover:underline">Lihat semua →</Link>
        </div>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada simulasi tersimpan. Klik "Simpan" di header untuk menyimpan periode ini.</p>
        ) : (
          <ul className="space-y-2">
            {history.slice(0, 3).map(h => (
              <li key={h.id} className="flex justify-between text-sm border-b border-border/40 pb-2 last:border-0">
                <span>{h.label}</span>
                <span className="text-muted-foreground">{shortDateID(h.savedAt.slice(0,10))}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function InsightCard({ icon, title, value, sub, tone = "default" }: {
  icon: React.ReactNode; title: string; value: string; sub?: string;
  tone?: "default"|"gold"|"destructive"|"success"|"warning";
}) {
  const toneClass = {
    default: "text-foreground",
    gold: "text-gold",
    destructive: "text-destructive",
    success: "text-success",
    warning: "text-warning",
  }[tone];
  return (
    <div className="glass-card p-4 hover:shadow-lg transition-shadow">
      <div className={`flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground mb-2`}>
        <span className={toneClass}>{icon}</span> {title}
      </div>
      <div className={`font-serif text-lg font-semibold ${toneClass}`}>{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
    </div>
  );
}
