import { lazy, Suspense } from "react";
import { Nav } from "./sections/Nav";
import { Hero } from "./sections/Hero";
import { VideoSection } from "./sections/VideoSection";
import { PhoneShowcase } from "./sections/PhoneShowcase";
import { PitchDeck } from "./sections/PitchDeck";
import { Footer } from "./sections/Footer";
import { useInView } from "./components/useInView";
import { h2, lead } from "./components/ui";
import { AgentPipeline } from "./sections/AgentPipeline";

// Dashboard-ul (simulare, heatmap, agenți) se încarcă doar când vizitatorul se apropie de el.
const DashboardStage = lazy(() => import("./dashboard/DashboardStage"));

function DashboardSection() {
  const [ref, near] = useInView<HTMLDivElement>({ rootMargin: "800px", once: true });
  return (
    <section id="dashboard" aria-labelledby="dashboard-title" className="border-t border-night-800">
      <div ref={ref} className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32">
        <h2 id="dashboard-title" className={`${h2} max-w-[24ch]`}>Organizatorul vede unde se aglomerează lumea cu 10 minute înainte</h2>
        <p className={lead}>Heatmap live și anonim, SOS cu locație, analiză pentru sponsori și agenți care propun unde să mute staff-ul. Mai jos rulează logica reală a dashboard-ului, cu date simulate.</p>
        <AgentPipeline />
        {near ? (
          <Suspense fallback={<div className="mt-12 h-[720px] rounded-2xl border border-night-800 bg-night-900" />}>
            <DashboardStage />
          </Suspense>
        ) : (
          <div className="mt-12 h-[720px] rounded-2xl border border-night-800 bg-night-900" />
        )}
      </div>
    </section>
  );
}

export function App() {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-paper focus:px-4 focus:py-2 focus:text-night-950">Sari la conținut</a>
      <Nav />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <Hero />
        <VideoSection />
        <PhoneShowcase />
        <DashboardSection />
        <PitchDeck />
      </main>
      <Footer />
    </>
  );
}
