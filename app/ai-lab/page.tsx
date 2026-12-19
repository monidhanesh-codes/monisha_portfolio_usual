"use client";

import StarField from "@/components/StarField";
import ExperimentCard, { type Experiment } from "@/components/ExperimentCard";

const EXPERIMENTS: Experiment[] = [
  {
    id: "zentangle-studio",
    title: "Zentangle Studio — Mindful Pattern Drawing",
    description:
      "An interactive Zentangle experience exploring the connection between creativity and mindfulness. Create repetitive patterns, slow down, and enjoy a calming creative break through an AI-assisted digital experience.",
    category: "AI EXPERIMENTS",
    tags: [
      "Mindful Art",
      "OpenCode AI",
      "AI Experiment",
      "Creative Coding",
    ],
    externalUrl: "https://zentanglesstudio.vercel.app/",
    imageUrl: "/zentangle-studio-card.png",
    imageAlt: "Zentangle Studio — Mindful Pattern Drawing preview",
    color: "#72E6E8",
    visualHighlight: "Mindful Pattern Drawing",
  },
  {
    id: "aadu-puli-aattam",
    title: "Aadu Puli Aattam — Ancient Tamil Strategy Game",
    description:
      "An ancient Tamil strategy game where the strength of the tiger meets the wisdom of the goats. Reimagined as an interactive digital experience, bringing a traditional strategy game to life through AI-assisted development.",
    category: "AI EXPERIMENTS",
    tags: [
      "Traditional Game",
      "OpenCode AI",
      "AI Experiment",
      "Game Development",
    ],
    externalUrl: "https://monisha-aadu-puli-aatam.vercel.app/",
    imageUrl: "/aadu-puli-card.png",
    imageAlt: "Aadu Puli Aattam — Ancient Tamil Strategy Game preview",
    color: "#72E6E8",
    visualHighlight: "Ancient Tamil Strategy Game",
  },
  {
    id: "fortune-cookies",
    title: "Fortune Cookies — A Little Surprise for Your Day",
    description:
      "One little cookie. One unexpected prediction. A whole lot of possibilities. An interactive fortune cookie experience where a simple click reveals a random, positive prediction, turning an everyday moment into a little surprise.",
    category: "CREATIVE EXPERIMENTS",
    tags: [
      "Creative Coding",
      "Interactive Experience",
      "Generative Experience",
      "Web Experiment",
    ],
    externalUrl: "https://fortunecookie-snowy.vercel.app/",
    imageUrl: "/fortune-cookie-card.jpg",
    imageAlt: "Fortune Cookies — A Little Surprise for Your Day preview",
    color: "#D99BCF",
    visualHighlight: "Interactive Fortune Prediction",
  },
];

// ─── Stacked Section ──────────────────────────────────────────────────────────

function StackedExperimentsSection({
  experiments,
}: {
  experiments: Experiment[];
}) {
  if (experiments.length === 0) {
    return (
      <div className="py-24 text-center text-[#B7C7D9] font-mono text-sm border border-dashed border-[#F2F6FA]/15 rounded-3xl">
        NO DISCOVERED EXPERIMENTS YET.
      </div>
    );
  }

  return (
    <section
      aria-label="AI Lab experiments"
      className="relative w-full flex flex-col pb-32 sm:pb-48"
    >
      {experiments.map((experiment, idx) => (
        <div
          key={experiment.id}
          className="stacked-project-card transition-all duration-300 mb-20 sm:mb-32 lg:mb-36"
          style={
            {
              "--card-index": idx,
              zIndex: idx + 1,
            } as React.CSSProperties
          }
        >
          <ExperimentCard experiment={experiment} index={idx} />
        </div>
      ))}
    </section>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AiLabPage() {
  return (
    <main className="min-h-screen px-5 sm:px-10 lg:px-16 pt-28 sm:pt-32 pb-32 sm:pb-36 relative overflow-x-clip">
      {/* Star Field */}
      <div className="absolute top-0 left-0 right-0 h-[650px] pointer-events-none z-0 overflow-hidden">
        <StarField seed={456} density={320} />
      </div>

      <div className="max-w-6xl mx-auto w-full relative z-10">
        {/* Page Header */}
        <div className="max-w-3xl mb-12 sm:mb-16 animate-fade-slide-up">
          <h1 className="text-4xl sm:text-6xl font-medium tracking-tight text-[#F2F6FA] leading-[1.05]">
            AI & Creative{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#72E6E8] to-[#AAA2C8]">
              Lab
            </span>
          </h1>

          <p className="mt-4 text-base sm:text-lg text-[#B7C7D9] leading-relaxed max-w-2xl">
            An exploratory space showcasing personal experiments, AI-assisted creations, interactive games, and creative web experiences — blending technology, play, and digital craftsmanship.
          </p>
        </div>

        {/* Experiments */}
        <StackedExperimentsSection experiments={EXPERIMENTS} />
      </div>
    </main>
  );
}
