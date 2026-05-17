import { createFileRoute } from "@tanstack/react-router";
import { useBudget } from "@/lib/budget-store";
import { StickyHeader } from "@/components/sticky-header";
import { formatDateID, formatIDR, monthName } from "@/lib/budget";
import { Trash2, Upload } from "lucide-react";

export const Route = createFileRoute("/riwayat")({
  head: () => ({ meta: [{ title: "Riwayat Simulasi · Gibikey Studio" }, { name: "description", content: "Daftar simulasi anggaran yang pernah kamu simpan." }] }),
  component: RiwayatPage,
});

function RiwayatPage() {
  const { history, loadSimulation, removeSimulation } = useBudget();

  return (
    <div>
      <StickyHeader />
      <section className="glass-card p-5">
        <h2 className="font-serif text-xl mb-3">💾 Riwayat Simulasi</h2>
        <div className="scroll-card" style={{ maxHeight: "calc(100vh - 280px)" }}>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-10">
              Belum ada simulasi tersimpan. Buka Dashboard → klik <b>Simpan</b> di header.
            </p>
          ) : (
            <ul className="space-y-2">
              {history.map(h => {
                const totalIn = h.incomes.reduce((s,i) => s + i.amount, 0);
                const totalBills = h.bills.reduce((s,b) => s + b.amount, 0);
                return (
                  <li key={h.id} className="glass-card-gold p-4 flex items-center justify-between gap-3 flex-wrap">
                    <div className="min-w-0 flex-1">
                      <div className="font-serif text-lg font-semibold text-gold">{h.label}</div>
                      <div className="text-xs text-muted-foreground">
                        Disimpan {formatDateID(h.savedAt.slice(0,10))} · {monthName(h.period.month)} {h.period.year}
                      </div>
                      <div className="text-xs mt-1">
                        Pemasukan: <b>{formatIDR(totalIn)}</b> · Tagihan: <b className="text-destructive">{formatIDR(totalBills)}</b> · {h.incomes.length} sumber · {h.bills.length} tagihan
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => loadSimulation(h.id)} className="btn-gold px-3 py-2 rounded-lg text-xs flex items-center gap-1">
                        <Upload className="w-3 h-3" /> Muat
                      </button>
                      <button onClick={() => removeSimulation(h.id)} className="px-3 py-2 rounded-lg text-destructive hover:bg-destructive/10 text-xs flex items-center gap-1">
                        <Trash2 className="w-3 h-3" /> Hapus
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
