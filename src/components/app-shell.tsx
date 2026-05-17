import { Link, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { LayoutDashboard, Calculator, BarChart3, Table2, CalendarDays, FileText, History, Menu, X } from "lucide-react";
import logo from "@/assets/logo-gibikey.png";

const items = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/simulasi", label: "Simulasi", icon: Calculator },
  { to: "/grafik", label: "Grafik", icon: BarChart3 },
  { to: "/rincian", label: "Rincian", icon: Table2 },
  { to: "/kalender", label: "Kalender", icon: CalendarDays },
  { to: "/laporan", label: "Laporan", icon: FileText },
  { to: "/riwayat", label: "Riwayat", icon: History },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (r) => r.location.pathname });

  return (
    <div className="min-h-screen flex w-full">
      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen w-64 z-40 transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-full glass-card-gold rounded-none lg:rounded-r-2xl flex flex-col p-5">
          <div className="flex items-center gap-3 mb-8">
            <img src={logo} alt="Gibikey Studio" className="w-12 h-12 drop-shadow-md" />
            <div>
              <div className="font-serif text-xl leading-tight text-gold font-semibold">Gibikey</div>
              <div className="text-xs text-muted-foreground tracking-widest uppercase">Studio</div>
            </div>
          </div>

          <nav className="flex-1 space-y-1">
            {items.map(({ to, label, icon: Icon }) => {
              const active = pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                    active
                      ? "btn-gold font-medium"
                      : "hover:bg-accent/50 text-foreground/80"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="text-[10px] text-muted-foreground text-center pt-4 border-t border-border/50">
            White-label · Gibikey Studio
            <br />© {new Date().getFullYear()}
          </div>
        </div>
      </aside>

      {open && (
        <div
          className="fixed inset-0 bg-black/30 z-30 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-20 glass-card rounded-none border-b border-border/50 flex items-center justify-between p-3">
          <button
            onClick={() => setOpen(!open)}
            className="p-2 rounded-lg hover:bg-accent/50"
            aria-label="Menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="flex items-center gap-2">
            <img src={logo} alt="" className="w-7 h-7" />
            <span className="font-serif text-lg text-gold font-semibold">Gibikey Studio</span>
          </div>
          <div className="w-9" />
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-[1400px] w-full mx-auto">
          {children}
        </main>

        <footer className="text-center text-xs text-muted-foreground py-6 border-t border-border/40">
          💎 Anggaran Keluarga · White-label by <span className="text-gold font-semibold">Gibikey Studio</span>
        </footer>
      </div>
    </div>
  );
}
