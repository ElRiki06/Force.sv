"use client";

import Image from "next/image";
import {
  motion,
  MotionConfig,
  stagger,
  useAnimate,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useEffect } from "react";
import { EditorialLink } from "@/components/ui/editorial-link";
import { OrganicStroke } from "./organic-stroke";

const ease = [0.22, 1, 0.36, 1] as const;
const depthSpring = { stiffness: 180, damping: 32, mass: 0.45 };

export function HomeHero() {
  const [scope, animate] = useAnimate<HTMLElement>();
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: scope,
    offset: ["start start", "end start"],
  });
  const smoothProgress = useSpring(scrollYProgress, depthSpring);
  const photoY = useTransform(smoothProgress, [0, 1], [0, 26]);
  const detailY = useTransform(smoothProgress, [0, 1], [0, -16]);
  // Enhance visible server-rendered content after hydration; no-JS stays complete.
  useEffect(() => {
    if (reducedMotion) return;
    const entrance = animate([
      [
        ".hero-photo-entry",
        { scale: [1.035, 1], y: [12, 0], opacity: [0.55, 1] },
        { duration: 0.7, ease, at: 0 },
      ],
      [
        ".hero-title-line",
        { y: ["105%", "0%"] },
        { duration: 0.65, delay: stagger(0.08), ease, at: 0.04 },
      ],
      [
        ".hero-detail-frame, .hero-detail figcaption",
        { opacity: [0, 1], y: [16, 0] },
        { duration: 0.6, ease, at: 0.16 },
      ],
      [
        ".hero-copy",
        { opacity: [0, 1], y: [10, 0] },
        { duration: 0.55, ease, at: 0.2 },
      ],
      [
        ".hero-stroke path",
        { strokeDashoffset: [1, 0] },
        { duration: 1.1, ease, at: 0.12 },
      ],
    ]);
    return () => entrance.stop();
  }, [animate, reducedMotion]);

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={scope}
        className="home-hero relative isolate"
        aria-labelledby="hero-title"
      >
        <div className="hero-composition relative">
          <div className="hero-heading">
            <p className="hero-signature">Pasos del alma</p>
            <h1 id="hero-title" className="hero-title">
              <span className="hero-title-window">
                <span className="hero-title-line">Alma</span>
              </span>{" "}
              <span className="hero-title-window hero-title-second">
                <span className="hero-title-line">en movimiento</span>
              </span>
            </h1>
          </div>

          <figure className="hero-photo">
            <div className="hero-photo-frame">
              <motion.div
                className="hero-photo-depth h-full w-full"
                style={{ y: reducedMotion ? 0 : photoY }}
              >
                <div className="hero-photo-entry relative h-full w-full">
                  <Image
                    src="/assets/editorial/alice-clean-1440.webp"
                    alt="Tacones Alice dorados de FORCÉ, en uso con un pantalón crema, sobre un fondo cálido."
                    fill
                    sizes="(min-width: 1600px) 752px, (min-width: 1100px) 47vw, (min-width: 600px) 65vw, 80vw"
                    preload
                    fetchPriority="high"
                    className="object-cover"
                  />
                </div>
              </motion.div>
            </div>
            <figcaption className="hero-photo-caption flex items-center justify-between">
              <span>Alice</span>
              <span>La elegancia de ser tú.</span>
            </figcaption>
          </figure>

          <div className="hero-copy">
            <p>
              Hay una forma de caminar que solo es tuya. Deja que cada paso
              hable de ti.
            </p>
            <EditorialLink href="/catalogo">Explorar colección</EditorialLink>
          </div>

          <motion.figure
            className="hero-detail"
            style={{ y: reducedMotion ? 0 : detailY }}
          >
            <div className="hero-detail-frame relative">
              <Image
                src="/assets/editorial/ibizas-640.webp"
                alt="Sandalias Ibizas doradas junto a un bolso tejido, bajo la luz del sol."
                fill
                sizes="(min-width: 1100px) 180px, (min-width: 600px) 130px, 120px"
                className="object-cover"
              />
            </div>
            <figcaption>
              Un poco de sol.
              <br />
              Mucho de ti.
            </figcaption>
          </motion.figure>

          <OrganicStroke />
          <p className="hero-side-note" aria-hidden="true">
            Belleza que te acompaña
          </p>
        </div>
        <div className="hero-postscript flex items-center justify-between">
          <p>A tu ritmo. A tu manera.</p>
          <span className="postscript-flourish" aria-hidden="true">
            <svg viewBox="0 0 90 30" fill="none">
              <path d="M2 23C29 22 40 3 49 7C58 12 38 28 47 24C61 18 68 5 87 7" />
            </svg>
          </span>
          <p>Hecho para sentir.</p>
        </div>
      </section>
    </MotionConfig>
  );
}
