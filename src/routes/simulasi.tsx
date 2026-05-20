import { createFileRoute } from "@tanstack/react-router";
import { useBudget } from "@/lib/budget-store";
import { StickyHeader } from "@/components/sticky-header";
import { uid, daysInMonth, monthName, formatIDR } from "@/lib/budget";
import { Plus, Trash2, Save, Edit3, BookmarkPlus, Bookmark } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/simulasi")({
  head: () => ({
    meta: [{ title: "Simulasi · Gibikey Studio" }, { name: "description", content: "Input periode, pemasukan, dan tagihan." }],
  }),
  component: SimulasiPage,
});

function SimulasiPage() {
  const { state, setPeriod, setIncomes, setBills, templates, setTemplates } = useBudget();

  return (
    <div>
      <StickyHeader />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <PeriodCard />
        <IncomesCard />
        <BillsCard />
        <TemplatesCard />
      </div>
    </div>
  );
}

function PeriodCard() {
  const { state, setPeriod } = useBudget();
  const N = daysInMonth(state.period.year, state.period.month);
  return (
    <section className="glass-card-gold p-5">
      <h2 className="font-serif text-xl mb-3">📅 Periode</h2>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm">
          Bulan
          <select
            value={state.period.month}
            onChange={(e) => setPeriod({ ...state.period, month: Number(e.target.value) })}
            className="w-full mt-1 px-3 py-2 rounded-lg bg-input/40 border border-border"
          >
            {Array.from({length:12}).map((_,i) => (
              <option key={i+1} value={i+1}>{monthName(i+1)}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Tahun
          <input
            type="number"
            value={state.period.year}
            onChange={(e) => setPeriod({ ...state.period, year: Number(e.target.value) })}
            className="w-full mt-1 px-3 py-2 rounded-lg bg-input/40 border border-border"
          />
        </label>
      </div>
      <p className="text-xs text-muted-foreground mt-2">{N} hari · Mode <b>Gabung Total</b> · Pembulatan harian ke kelipatan 10.000</p>
    </section>
  );
}

function IncomesCard() {
  const { state, setIncomes } = useBudget();
  const { incomes, period } = state;

  const add = () => {
    const iso = `${period.year}-${String(period.month).padStart(2,"0")}-01`;
    setIncomes([...incomes, { id: uid(), name: "Sumber Baru", amount: 0, payDate: iso }]);
  };
  const update = (id: string, patch: Partial<typeof incomes[0]>) =>
    setIncomes(incomes.map(i => i.id === id ? { ...i, ...patch } : i));
  const remove = (id: string) => setIncomes(incomes.filter(i => i.id !== id));

  return (
    <section className="glass-card p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-serif text-xl">💰 Sumber Pemasukan</h2>
        <button onClick={add} className="btn-gold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1">
          <Plus className="w-3 h-3" /> Tambah
        </button>
      </div>
      <div className="scroll-card space-y-3 pr-1">
        {incomes.map(i => (
          <div key={i.id} className="p-3 rounded-lg border border-border/60 bg-background/40 space-y-2">
            <div className="flex gap-2">
              <input
                value={i.name}
                onChange={e => update(i.id, { name: e.target.value })}
                className="flex-1 px-2 py-1.5 rounded-md bg-input/40 border border-border text-sm"
                placeholder="Nama (Gaji, Bonus, dst)"
              />
              <button onClick={() => remove(i.id)} className="text-destructive hover:bg-destructive/10 p-1.5 rounded-md">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs">
                Jumlah
                <input
                  type="number"
                  value={i.amount}
                  onChange={e => update(i.id, { amount: Number(e.target.value) })}
                  className="w-full mt-1 px-2 py-1.5 rounded-md bg-input/40 border border-border text-sm"
                />
              </label>
              <label className="text-xs">
                Cair tgl
                <input
                  type="date"
                  value={i.payDate}
                  onChange={e => update(i.id, { payDate: e.target.value })}
                  className="w-full mt-1 px-2 py-1.5 rounded-md bg-input/40 border border-border text-sm"
                />
              </label>
            </div>
            <p className="text-[10px] text-muted-foreground">{formatIDR(i.amount)}</p>
          </div>
        ))}
        {incomes.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">Belum ada sumber pemasukan.</p>}
      </div>
    </section>
  );
}

function BillsCard() {
  const { state, setBills, templates, setTemplates } = useBudget();
  const { bills, period } = state;
  const N = daysInMonth(period.year, period.month);
  const [editingId, setEditingId] = useState<string | null>(null);

  const add = () => {
    const id = uid();
    setBills([...bills, { id, name: "Tagihan Baru", amount: 0, dueDay: 1, kind: "once" }]);
    setEditingId(id);
  };
  const update = (id: string, patch: Partial<typeof bills[0]>) =>
    setBills(bills.map(b => b.id === id ? { ...b, ...patch } : b));
  const remove = (id: string) => setBills(bills.filter(b => b.id !== id));
  const clamp = (n: number) => Math.min(N, Math.max(1, n || 1));

  const saveAsTemplate = (b: typeof bills[0]) => {
    if (!templates.find(t => t.name === b.name)) {
      setTemplates([...templates, { ...b, id: uid() }]);
    }
  };

  return (
    <section className="glass-card p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-serif text-xl">🧾 Tagihan</h2>
        <button onClick={add} className="btn-gold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1">
          <Plus className="w-3 h-3" /> Tambah
        </button>
      </div>
      <div className="scroll-card space-y-2 pr-1">
        {bills.map(b => {
          const isEditing = editingId === b.id;
          const kind = b.kind ?? "once";
          const isRange = kind === "range";
          return (
            <div key={b.id} className="p-3 rounded-lg border border-border/60 bg-background/40">
              {isEditing ? (
                <div className="space-y-2">
                  <input
                    value={b.name}
                    onChange={e => update(b.id, { name: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-md bg-input/40 border border-border text-sm"
                    placeholder="Nama"
                  />
                  <div className="flex gap-1 text-xs">
                    <button
                      onClick={() => update(b.id, { kind: "once" })}
                      className={`flex-1 px-2 py-1.5 rounded-md border ${!isRange ? "btn-gold border-transparent" : "border-border bg-input/40"}`}
                    >📌 Sekali bayar</button>
                    <button
                      onClick={() => update(b.id, { kind: "range", startDay: b.startDay ?? b.dueDay ?? 1, endDay: b.endDay ?? N })}
                      className={`flex-1 px-2 py-1.5 rounded-md border ${isRange ? "btn-gold border-transparent" : "border-border bg-input/40"}`}
                    >📅 Rentang tanggal</button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-xs">
                      {isRange ? "Nominal /hari" : "Nominal"}
                      <input
                        type="number"
                        value={b.amount}
                        onChange={e => update(b.id, { amount: Number(e.target.value) })}
                        className="w-full mt-1 px-2 py-1.5 rounded-md bg-input/40 border border-border text-sm"
                      />
                    </label>
                    {!isRange ? (
                      <label className="text-xs">
                        Tgl jatuh tempo (1-{N})
                        <input
                          type="number" min={1} max={N}
                          value={b.dueDay}
                          onChange={e => update(b.id, { dueDay: clamp(Number(e.target.value)) })}
                          className="w-full mt-1 px-2 py-1.5 rounded-md bg-input/40 border border-border text-sm"
                        />
                      </label>
                    ) : (
                      <div className="grid grid-cols-2 gap-1">
                        <label className="text-xs">
                          Dari tgl
                          <input
                            type="number" min={1} max={N}
                            value={b.startDay ?? 1}
                            onChange={e => update(b.id, { startDay: clamp(Number(e.target.value)) })}
                            className="w-full mt-1 px-2 py-1.5 rounded-md bg-input/40 border border-border text-sm"
                          />
                        </label>
                        <label className="text-xs">
                          Sampai
                          <input
                            type="number" min={1} max={N}
                            value={b.endDay ?? N}
                            onChange={e => update(b.id, { endDay: clamp(Number(e.target.value)) })}
                            className="w-full mt-1 px-2 py-1.5 rounded-md bg-input/40 border border-border text-sm"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                  {isRange && (
                    <p className="text-[10px] text-muted-foreground">
                      Total bulan ini: <b>{formatIDR(b.amount * Math.max(0, (Math.min(N, b.endDay ?? N) - Math.min(N, b.startDay ?? 1) + 1)))}</b>
                    </p>
                  )}
                  <div className="flex gap-2">
                    <button onClick={() => setEditingId(null)} className="btn-gold px-3 py-1.5 rounded-md text-xs flex items-center gap-1">
                      <Save className="w-3 h-3" /> Save
                    </button>
                    <button onClick={() => saveAsTemplate(b)} className="px-3 py-1.5 rounded-md text-xs glass-card flex items-center gap-1">
                      <BookmarkPlus className="w-3 h-3" /> Simpan template
                    </button>
                    <button onClick={() => remove(b.id)} className="text-destructive hover:bg-destructive/10 p-1.5 rounded-md ml-auto">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium text-sm truncate">{b.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {isRange
                        ? `Tgl ${b.startDay}–${b.endDay} · ${formatIDR(b.amount)}/hari`
                        : `Tgl ${b.dueDay} · ${formatIDR(b.amount)}`}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setEditingId(b.id)} className="p-1.5 rounded-md hover:bg-accent/50">
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button onClick={() => remove(b.id)} className="p-1.5 rounded-md text-destructive hover:bg-destructive/10">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {bills.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">Belum ada tagihan.</p>}
      </div>
    </section>
  );
}

function TemplatesCard() {
  const { state, setBills, templates, setTemplates } = useBudget();

  const useTemplate = (t: typeof templates[0]) => {
    setBills([...state.bills, { ...t, id: uid() }]);
  };
  const removeT = (id: string) => setTemplates(templates.filter(t => t.id !== id));

  return (
    <section className="glass-card p-5">
      <h2 className="font-serif text-xl mb-3 flex items-center gap-2"><Bookmark className="w-5 h-5 text-gold" /> Template Tagihan</h2>
      <p className="text-xs text-muted-foreground mb-3">Klik "Simpan template" di tagihan untuk menyimpan, lalu pakai ulang bulan depan.</p>
      <div className="scroll-card space-y-2 pr-1">
        {templates.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">Belum ada template.</p>
        ) : templates.map(t => (
          <div key={t.id} className="flex items-center justify-between p-2.5 rounded-lg border border-border/60 bg-background/40">
            <div className="text-sm">
              <div className="font-medium">{t.name}</div>
              <div className="text-xs text-muted-foreground">
                {t.kind === "range"
                  ? `Tgl ${t.startDay}–${t.endDay} · ${formatIDR(t.amount)}/hari`
                  : `Tgl ${t.dueDay} · ${formatIDR(t.amount)}`}
              </div>
            </div>
            <div className="flex gap-1">
              <button onClick={() => useTemplate(t)} className="btn-gold px-2.5 py-1 rounded-md text-xs">+ Pakai</button>
              <button onClick={() => removeT(t.id)} className="p-1.5 rounded-md text-destructive hover:bg-destructive/10">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
