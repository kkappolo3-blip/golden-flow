import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  Link,
} from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { AppShell } from "@/components/app-shell";
import { BudgetProvider } from "@/lib/budget-store";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass-card-gold p-10 text-center max-w-md">
        <h1 className="font-serif text-6xl text-gold font-semibold">404</h1>
        <p className="mt-3 text-muted-foreground">Halaman tidak ditemukan.</p>
        <Link to="/" className="btn-gold inline-block mt-6 px-5 py-2 rounded-lg text-sm">Kembali ke Dashboard</Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass-card-gold p-10 text-center max-w-md">
        <h1 className="font-serif text-2xl">Ada yang salah</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
        <button
          onClick={() => { router.invalidate(); reset(); }}
          className="btn-gold mt-6 px-5 py-2 rounded-lg text-sm"
        >Coba lagi</button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Gibikey Studio · Anggaran Keluarga" },
      { name: "description", content: "Tool perencanaan anggaran keluarga mewah — multi sumber pemasukan, insight pintar, kalender, laporan WA. White-label Gibikey Studio." },
      { name: "author", content: "Gibikey Studio" },
      { property: "og:title", content: "Gibikey Studio · Anggaran Keluarga" },
      { property: "og:description", content: "Perencana anggaran bulanan dengan tema mewah hitam-emas." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/favicon.png" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Inter:wght@400;500;600&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <BudgetProvider>
        <AppShell>
          <Outlet />
        </AppShell>
      </BudgetProvider>
    </QueryClientProvider>
  );
}
