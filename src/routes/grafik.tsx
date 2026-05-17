import { createFileRoute } from "@tanstack/react-router";
import { useBudget } from "@/lib/budget-store";
import { StickyHeader } from "@/components/sticky-header";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid, Legend } from "recharts";
import { formatIDR } from "@/lib/budget";

export const Route = createFileRoute("/grafik")({
  head: () => ({ meta: [{ title: "Grafik · Gibikey Studio" }, { name: "description", content: "Grafik bar harian — bar emas menandai hari tagihan." }] }),
  component: GrafikPage,
});

function GrafikPage() {
  const { result } = useBudget();
  const data = result.rows.map(r => ({
    day: r.day,
    Harian: r.dailyBudget,
    Tagihan: r.billsTotal,
    Total: r.total,
    hasBill: r.billsTotal > 0,
  }));

  return (
    <div>
      <StickyHeader />
      <section className="glass-card p-5 mb-5">
        <h2 className="font-serif text-xl mb-1">📊 Grafik Harian</h2>
        <p className="text-xs text-muted-foreground mb-4">Bar <span className="text-gold font-semibold">emas</span> menandai hari ada tagihan. Bar abu = harian biasa.</p>
        <div className="scroll-card" style={{ maxHeight: "520px" }}>
          <ResponsiveContainer width="100%" height={420}>
            <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.85 0.04 80 / 0.5)" />
              <XAxis dataKey="day" stroke="oklch(0.4 0.03 70)" fontSize={11} />
              <YAxis stroke="oklch(0.4 0.03 70)" fontSize={11} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
              <Tooltip
                contentStyle={{
                  background: "oklch(0.99 0.01 85)",
                  border: "1px solid oklch(0.82 0.1 80)",
                  borderRadius: "12px",
                  fontFamily: "Inter, sans-serif",
                  fontSize: "12px",
                }}
                formatter={(v: number) => formatIDR(v)}
                labelFormatter={(d) => `Tanggal ${d}`}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="Harian" radius={[6,6,0,0]}>
                {data.map((d, i) => (
                  <Cell key={i} fill={d.hasBill ? "oklch(0.78 0.14 78)" : "oklch(0.85 0.04 80)"} />
                ))}
              </Bar>
              <Bar dataKey="Tagihan" fill="oklch(0.58 0.22 27)" radius={[6,6,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
