"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, Layers } from "lucide-react";

export interface Experiment {
  id: string;
  title: string;
  tagline?: string;
  description: string;
  category: string;
  tags: string[];
  externalUrl: string;
  imageUrl?: string;
  imageAlt?: string;
  ctaLabel?: string;
  color?: string;
  visualHighlight?: string;
}

interface ExperimentCardProps {
  experiment: Experiment;
  index: number;
}

export default function ExperimentCard({
  experiment,
  index,
}: ExperimentCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  const displayNumber = String(index + 1).padStart(2, "0");
  const ctaLabel = experiment.ctaLabel ?? "VIEW EXPERIMENT";

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!cardRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const normX = (x - rect.width / 2) / (rect.width / 2);
    const normY = (y - rect.height / 2) / (rect.height / 2);

    cardRef.current.style.setProperty("--mouse-x", `${(x / rect.width) * 100}%`);
    cardRef.current.style.setProperty("--mouse-y", `${(y / rect.height) * 100}%`);
    cardRef.current.style.setProperty("--tilt-x", `${-normY * 1.2}deg`);
    cardRef.current.style.setProperty("--tilt-y", `${normX * 1.2}deg`);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (!cardRef.current) return;
    cardRef.current.style.setProperty("--tilt-x", "0deg");
    cardRef.current.style.setProperty("--tilt-y", "0deg");
    cardRef.current.style.setProperty("--mouse-x", "50%");
    cardRef.current.style.setProperty("--mouse-y", "50%");
  };

  return (
    <article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      style={
        {
          perspective: "1200px",
          transformStyle: "preserve-3d",
          transform: isHovered
            ? "rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg))"
            : "rotateX(0deg) rotateY(0deg)",
          transition:
            "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.35s ease, box-shadow 0.35s ease",
        } as React.CSSProperties
      }
      className="group relative w-full max-w-6xl mx-auto rounded-2xl sm:rounded-[28px] overflow-hidden bg-gradient-to-br from-[#13253D] via-[#172B45] to-[#11243C] border border-[#72E6E8]/25 hover:border-[#72E6E8]/50 shadow-[0_20px_60px_rgba(0,0,0,0.4),0_0_30px_rgba(72,201,208,0.06)] hover:shadow-[0_25px_70px_rgba(0,0,0,0.5),0_0_40px_rgba(114,230,232,0.16)] p-5 sm:p-8 lg:p-11 xl:p-12 motion-reduce:transform-none"
    >
      {/* Subtle cursor-following ambient light */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none transition-opacity duration-300 z-0 opacity-0 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(circle 460px at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(114,230,232,0.12) 0%, rgba(23,43,69,0.06) 50%, transparent 80%)",
        }}
      />

      {/* Top luminous sheen line */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#72E6E8]/30 to-transparent pointer-events-none z-10"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 xl:gap-12 items-center relative z-10">
        {/* Left Column — Project Information (~42% width) */}
        <div className="lg:col-span-5 flex flex-col justify-between h-full">
          <div>
            {/* Auto-generated Experiment Number + Category */}
            <div className="flex items-center gap-2 text-[11px] sm:text-xs font-mono text-[#AAA2C8] mb-2.5 sm:mb-3.5">
              <span className="text-[#72E6E8] font-bold text-xs sm:text-sm tracking-widest">
                {displayNumber}
              </span>
              <span aria-hidden="true" className="text-[#72E6E8]/45">
                /
              </span>
              <span className="uppercase tracking-[0.14em] text-[#B7C7D9]">
                {experiment.category}
              </span>
            </div>

            {/* Prominent Cyan Title */}
            <h2 className="text-2xl sm:text-3xl lg:text-[2.05rem] xl:text-[2.35rem] font-semibold tracking-tight leading-[1.15] text-[#72E6E8]">
              {experiment.title}
            </h2>

            {experiment.tagline && (
              <p className="text-xs sm:text-sm font-mono text-[#AAA2C8] mt-1.5 sm:mt-2">
                {experiment.tagline}
              </p>
            )}

            {/* Description (3–4 lines, never clipped) */}
            <p className="mt-3 sm:mt-4 text-[13.5px] sm:text-[15px] text-[#B7C7D9] leading-[1.68] font-light">
              {experiment.description}
            </p>
          </div>

          {/* Divider + Tags + CTA */}
          <div className="mt-5 sm:mt-6 pt-4 sm:pt-5 border-t border-[#F2F6FA]/12 flex flex-col gap-4 sm:gap-5">
            {/* Rounded Pill Tags */}
            <ul
              aria-label={`${experiment.title} technologies and categories`}
              className="flex flex-wrap gap-2 list-none m-0 p-0"
            >
              {experiment.tags.map((tag) => (
                <li
                  key={tag}
                  className="px-3 py-1 rounded-full text-[10.5px] sm:text-xs font-mono bg-[#142B52]/75 text-[#B7C7D9] border border-[#72E6E8]/15"
                >
                  {tag}
                </li>
              ))}
            </ul>

            {/* Primary Glowing Cyan CTA (sole clickable action) */}
            <div>
              <a
                href={experiment.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${ctaLabel}: ${experiment.title} (opens in a new tab)`}
                className="group/cta w-full sm:w-auto justify-center inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full text-[11px] sm:text-xs font-mono font-medium tracking-[0.08em] text-[#72E6E8] bg-[#72E6E8]/12 hover:bg-[#72E6E8]/22 border border-[#72E6E8]/45 hover:border-[#72E6E8]/80 transition-all duration-300 shadow-[0_0_20px_rgba(114,230,232,0.18)] hover:shadow-[0_0_28px_rgba(114,230,232,0.38)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#72E6E8]/75 focus-visible:ring-offset-2 focus-visible:ring-offset-[#172B45] cursor-pointer"
              >
                <span>{ctaLabel}</span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-300 ease-out group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5 motion-reduce:transform-none"
                />
              </a>
            </div>
          </div>
        </div>

        {/* Right Column — Landscape Project Visual (~58% width) */}
        <div className="lg:col-span-7">
          <div className="relative w-full aspect-[16/10] rounded-xl sm:rounded-2xl bg-[#0b1528] border border-[#72E6E8]/15 group-hover:border-[#72E6E8]/35 overflow-hidden shadow-[0_14px_38px_rgba(0,0,0,0.38)] transition-colors duration-300 flex items-center justify-center">
            {experiment.imageUrl ? (
              <img
                src={experiment.imageUrl}
                alt={experiment.imageAlt || `${experiment.title} preview`}
                loading={index === 0 ? "eager" : "lazy"}
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transform-none"
              />
            ) : (
              <div className="relative w-full h-full p-6 flex flex-col justify-between bg-gradient-to-br from-[#172B45] via-[#142B52] to-[#0b1528]">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 opacity-15 pointer-events-none"
                  style={{
                    backgroundImage:
                      "radial-gradient(#72E6E8 1px, transparent 1px)",
                    backgroundSize: "16px 16px",
                  }}
                />
                <div className="flex items-center justify-between border-b border-[#F2F6FA]/10 pb-2 relative z-10">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#72E6E8]" />
                    <span className="w-2 h-2 rounded-full bg-[#AAA2C8]" />
                    <span className="w-2 h-2 rounded-full bg-[#D99BCF]" />
                  </div>
                  <span className="text-xs font-mono text-[#72E6E8]/90 uppercase tracking-widest truncate">
                    {experiment.visualHighlight || experiment.title}
                  </span>
                </div>
                <div className="my-auto flex items-center justify-center relative z-10">
                  <div
                    className="w-14 h-14 rounded-full border border-dashed flex items-center justify-center transition-transform duration-500 group-hover:scale-110 motion-reduce:transform-none"
                    style={{
                      borderColor: experiment.color || "#72E6E8",
                      boxShadow: `0 0 25px ${experiment.color || "#72E6E8"}40`,
                    }}
                  >
                    <Layers
                      aria-hidden="true"
                      className="w-7 h-7 transition-transform duration-500 group-hover:rotate-12 motion-reduce:transform-none"
                      style={{ color: experiment.color || "#72E6E8" }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
