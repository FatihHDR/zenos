import { useEffect, useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import type { Status } from "@/components/StatusPill";
import { useHealth } from "@/hooks/useApi";
import { useRoute, type Route } from "@/lib/router";
import { AskPage } from "@/pages/AskPage";
import { ExplorePage } from "@/pages/ExplorePage";
import { LibraryPage } from "@/pages/LibraryPage";
import { SystemPage } from "@/pages/SystemPage";
import { AboutPage } from "@/pages/AboutPage";

const META: Record<Route, { title: string; subtitle: string; newChat: boolean }> = {
  ask: { title: "Tanya Jawab", subtitle: "Chat bersitasi atas korpus terindeks", newChat: true },
  search: { title: "Eksplorasi", subtitle: "Hybrid retrieval & cross-encoder reranking", newChat: false },
  library: { title: "Korpus", subtitle: "3 dokumen · 223 chunk · ~101k token", newChat: false },
  system: { title: "Sistem", subtitle: "Status & konfigurasi API", newChat: false },
  about: { title: "Tentang", subtitle: "Cara kerja Hybrid RAG Zenos", newChat: false },
};

export function App() {
  const { route, params } = useRoute();
  const { health, error, loading } = useHealth();
  const [navOpen, setNavOpen] = useState(false);

  const status: Status = loading && !health ? "loading" : error || !health ? "offline" : "online";
  const meta = META[route];

  useEffect(() => {
    setNavOpen(false);
  }, [route]);

  return (
    <div className="flex h-[100dvh] overflow-hidden">
      <Sidebar
        route={route}
        open={navOpen}
        onClose={() => setNavOpen(false)}
        status={status}
        points={health?.points}
        collection={health?.collection}
      />

      {navOpen && (
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setNavOpen(false)}
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          title={meta.title}
          subtitle={meta.subtitle}
          status={status}
          onMenu={() => setNavOpen(true)}
          showNewChat={meta.newChat}
        />
        <main className="relative min-h-0 flex-1 overflow-y-auto">
          {route === "ask" && <AskPage />}
          {route === "search" && <ExplorePage initialQuery={params.get("q") ?? ""} />}
          {route === "library" && <LibraryPage />}
          {route === "system" && <SystemPage />}
          {route === "about" && <AboutPage />}
        </main>
      </div>
    </div>
  );
}
