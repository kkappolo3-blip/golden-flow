import { createFileRoute } from "@tanstack/react-router";
import { useBudget } from "@/lib/budget-store";
import { StickyHeader } from "@/components/sticky-header";
import { formatIDR } from "@/lib/budget";

export const Route = createFileRoute("/rincian")({
  head: () => ({ meta: [{ title: "Rincian Harian · Gibikey Studio" }, { name: "description", content: "Tabel rincian harian: tgl, harian, tagihan, total." }] }),
  component: RincianPage,
});

function RincianPage() {
  const { result } = useBudget();
  return (
    <div>
      <StickyHeader />
      <section className="glass-card p-5">
        <h2 className="font-serif text-xl mb-3">📋 Rincian Harian</h2>
        <div className="scroll-card" style={{ maxHeight: "32rem" }}>
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-background/90 backdrop-blur z-10">
              <tr className="text-left border-b-2 border-gold/40">
                <th className="py-2 px-2 font-serif text-gold">Tgl</th>
                <th className="py-2 px-2 font-serif text-gold">Harian</th>
                <th className="py-2 px-2 font-serif text-gold">Tagihan</th>
                <th className="py-2 px-2 font-serif text-gold text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map(r => (
                <tr key={r.date} className="border-b border-border/40 hover:bg-accent/30">
                  <td className="py-2 px-2 font-medium">{r.day}</td>
                  <td className="py-2 px-2" style={{ color: "oklch(0.5 0.18 250)" }}>{formatIDR(r.dailyBudget)}</td>
                  <td className="py-2 px-2 text-xs">
                    {r.bills.length === 0 ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <div className="space-y-0.5">
                        {r.bills.map(b => (
                          <div key={b.id} className="text-destructive">
                            {b.name} <span className="font-mono">{formatIDR(b.amount)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className={`py-2 px-2 text-right font-bold ${r.total < 0 ? "text-destructive" : ""}`}>
                    {formatIDR(r.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
