import { createFileRoute } from "@tanstack/react-router";
import { useBudget } from "@/lib/budget-store";
import { StickyHeader } from "@/components/sticky-header";
import { daysInMonth, formatIDR, monthName } from "@/lib/budget";
import { useState } from "react";

export const Route = createFileRoute("/kalender")({
  head: () => ({ meta: [{ title: "Kalender · Gibikey Studio" }, { name: "description", content: "Kalender visual bulanan dengan highlight tagihan & income." }] }),
  component: KalenderPage,
});

function KalenderPage() {
  const { state, result } = useBudget();
  const { period } = state;
  const N = daysInMonth(period.year, period.month);
  const firstDow = new Date(period.year, period.month - 1, 1).getDay();
  const [hovered, setHovered] = useState<number | null>(null);

  const days: (number | null)[] = [];
  for (let i = 0; i < firstDow; i++) days.push(null);
  for (let d = 1; d <= N; d++) days.push(d);

  const dows = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

  return (
    <div>
      <StickyHeader />
      <section className="glass-card p-5">
        <h2 className="font-serif text-2xl mb-1 text-gold">📅 {monthName(period.month)} {period.year}</h2>
        <p className="text-xs text-muted-foreground mb-4">
          <span className="inline-block w-3 h-3 rounded bg-success/70 align-middle"></span> Income cair
          <span className="mx-3"></span>
          <span className="inline-block w-3 h-3 rounded bg-gold align-middle"></span> Hari tagihan
          <span className="mx-3"></span>
          <span className="inline-block w-3 h-3 rounded bg-destructive/70 align-middle"></span> Defisit
        </p>

        <div className="scroll-card" style={{ maxHeight: "calc(100vh - 250px)" }}>
          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-muted-foreground mb-2">
            {dows.map(d => <div key={d} className="py-1">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {days.map((d, i) => {
              if (d === null) return <div key={i} />;
              const row = result.rows[d - 1];
              const hasBill = row.billsTotal > 0;
              const hasIncome = row.incomeIn > 0;
              const deficit = row.total < 0;

              let bg = "bg-background/40";
              if (deficit) bg = "bg-destructive/15 border-destructive/40";
              else if (hasBill) bg = "bg-gold/15 border-gold/40";
              if (hasIncome) bg += " ring-2 ring-success/60";

              return (
                <div
                  key={i}
                  onMouseEnter={() => setHovered(d)}
                  onMouseLeave={() => setHovered(null)}
                  className={`relative aspect-square rounded-lg border border-border/50 p-1.5 text-xs cursor-pointer hover:shadow-md transition-all ${bg}`}
                >
                  <div className="font-serif font-semibold text-base">{d}</div>
                  {hasIncome && <div className="text-[9px] text-success font-medium truncate">+{(row.incomeIn/1000).toFixed(0)}k</div>}
                  {hasBill && <div className="text-[9px] text-destructive font-medium truncate">-{(row.billsTotal/1000).toFixed(0)}k</div>}

                  {hovered === d && (
                    <div className="absolute z-20 bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 rounded-lg glass-card-gold text-left shadow-xl">
                      <div className="font-serif font-semibold text-gold mb-1">Tgl {d}</div>
                      <div className="text-[11px] space-y-0.5">
                        <div>Harian: <b>{formatIDR(row.dailyBudget)}</b></div>
                        {hasIncome && <div className="text-success">+Income: {formatIDR(row.incomeIn)}</div>}
                        {row.bills.map(b => (
                          <div key={b.id} className="text-destructive">• {b.name}: {formatIDR(b.amount)}</div>
                        ))}
                        <div className="pt-1 border-t border-border/40 mt-1">
                          Sisa hari: <b className={row.total<0?"text-destructive":""}>{formatIDR(row.total)}</b>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
