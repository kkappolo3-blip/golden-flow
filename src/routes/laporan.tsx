import { createFileRoute } from "@tanstack/react-router";
import { useBudget } from "@/lib/budget-store";
import { StickyHeader } from "@/components/sticky-header";
import { buildReportWA, buildCSV, downloadCSV, monthName } from "@/lib/budget";
import { Share2, Download, Copy, Check } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/laporan")({
  head: () => ({ meta: [{ title: "Laporan · Gibikey Studio" }, { name: "description", content: "Pratinjau & share laporan WhatsApp, copy, atau export CSV." }] }),
  component: LaporanPage,
});

function LaporanPage() {
  const { state, result } = useBudget();
  const [copied, setCopied] = useState(false);
  const report = buildReportWA(state.period, state.incomes, state.bills, result);

  const onShare = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(report)}`, "_blank");
  };
  const onCopy = async () => {
    await navigator.clipboard.writeText(report);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const onCSV = () => {
    downloadCSV(`anggaran-${state.period.year}-${String(state.period.month).padStart(2,"0")}.csv`, buildCSV(result));
  };

  return (
    <div>
      <StickyHeader />
      <section className="glass-card-gold p-5 mb-5">
        <h2 className="font-serif text-xl mb-3">📄 Pratinjau Laporan</h2>
        <div className="flex flex-wrap gap-2 mb-4">
          <button onClick={onShare} className="btn-gold px-4 py-2 rounded-lg text-sm flex items-center gap-2">
            <Share2 className="w-4 h-4" /> Share WhatsApp
          </button>
          <button onClick={onCopy} className="glass-card px-4 py-2 rounded-lg text-sm flex items-center gap-2 hover:bg-accent/50">
            {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />} {copied ? "Tersalin!" : "Copy laporan"}
          </button>
          <button onClick={onCSV} className="glass-card px-4 py-2 rounded-lg text-sm flex items-center gap-2 hover:bg-accent/50">
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
        <div className="scroll-card glass-card p-4" style={{ maxHeight: "calc(100vh - 320px)" }}>
          <pre className="text-xs font-mono whitespace-pre-wrap leading-relaxed">{report}</pre>
        </div>
      </section>
    </div>
  );
}
