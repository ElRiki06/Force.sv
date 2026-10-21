"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import {
  motion,
  MotionConfig,
  useAnimate,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import type {
  EditorialPhoto,
  StyleStory as StyleStoryData,
} from "@/types/style-story";

const ease = [0.22, 1, 0.36, 1] as const;
const depthSpring = { stiffness: 150, damping: 30, mass: 0.4 };

function StoryPhoto({
  photo,
  className,
}: {
  photo: EditorialPhoto;
  className: string;
}) {
  return (
    <div className={`style-image ${className}`}>
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        sizes={
          className === "style-detail-image"
            ? "(min-width: 1000px) 20vw, 34vw"
            : "(min-width: 1600px) 640px, (min-width: 1000px) 44vw, 86vw"
        }
        loading="lazy"
      />
    </div>
  );
}

export function StyleStory({ story }: { story: StyleStoryData }) {
  const [scope, animate] = useAnimate<HTMLElement>();
  const visible = useInView(scope, { once: true, amount: 0.15 });
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: scope,
    offset: ["start end", "end start"],
  });
  const progress = useSpring(scrollYProgress, depthSpring);
  const y = useTransform(progress, [0, 1], [-10, 10]);

  // Progressive enhancement: SSR/no-JS content is fully visible. Each scene
  // reveals once, while its bounded depth stays on Motion values, outside React.
  useEffect(() => {
    if (!visible || reduced) return;
    const controls = animate([
      [
        ".style-photo-reveal",
        { opacity: [0.65, 1], scale: [1.035, 1] },
        { duration: 0.6, ease, at: 0 },
      ],
      [
        ".style-story-copy",
        { y: [14, 0], opacity: [0.65, 1] },
        { duration: 0.5, ease, at: 0.06 },
      ],
      [
        ".style-organic-stroke path",
        { pathLength: [0, 1] },
        { duration: 0.8, ease, at: 0.05 },
      ],
    ]);
    return () => controls.stop();
  }, [animate, reduced, visible]);

  return (
    <MotionConfig reducedMotion="user">
      <article
        ref={scope}
        className={`style-story style-story--${story.composition}`}
        data-style={story.slug}
      >
        <Link
          href={story.href}
          prefetch={false}
          className="style-story-link"
          aria-label={`Explorar ${story.name.toLowerCase()}`}
          onFocus={(event) => {
            if (event.currentTarget.matches(":focus-visible")) {
              event.currentTarget
                .querySelector(".style-discover")
                ?.scrollIntoView({ block: "center", behavior: "instant" });
            }
          }}
        >
          <div className="style-photo-main">
            <motion.div
              className="style-photo-depth"
              style={{ y: reduced ? 0 : y }}
            >
              <div className="style-photo-reveal">
                <StoryPhoto photo={story.photo} className="style-main-image" />
              </div>
            </motion.div>
          </div>
          {story.detail ? (
            <div className="style-photo-detail">
              <div className="style-photo-reveal">
                <StoryPhoto
                  photo={story.detail}
                  className="style-detail-image"
                />
              </div>
            </div>
          ) : null}
          <div className="style-story-copy">
            <p className="style-phrase">{story.phrase}</p>
            <h3>{story.name}</h3>
            {story.composition === "architecture" ? (
              <span className="style-category-note">Wedges</span>
            ) : null}
            <p className="style-description">{story.description}</p>
            <span className="style-discover">
              Explorar {story.name.toLowerCase()}
              <span className="style-link-orbit" aria-hidden="true">
                <svg viewBox="0 0 32 20" fill="none">
                  <path d="M2 10h26M21 3l7 7-7 7" />
                </svg>
              </span>
            </span>
          </div>
          <svg
            className="style-organic-stroke"
            viewBox="0 0 600 460"
            fill="none"
            aria-hidden="true"
            preserveAspectRatio="none"
          >
            <path
              d={
                story.composition === "architecture"
                  ? "M4 360C120 440 272 450 342 350S550 86 568 154 356 338 406 230 534 33 596 12"
                  : "M4 390C110 453 290 404 385 273S511 36 469 48 383 225 458 240 552 199 596 148"
              }
            />
          </svg>
        </Link>
      </article>
    </MotionConfig>
  );
}
