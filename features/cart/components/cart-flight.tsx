"use client";

import { useEffect, useRef, type RefObject } from "react";
import { animate, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";
import { CART_FLIGHT_EVENT } from "../cart-flight-event";
import "./cart-flight.css";

type Point = { x: number; y: number };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function point(a: Point, b: Point, c: Point, t: number): Point {
  return { x: mix(mix(a.x, b.x, t), mix(b.x, c.x, t), t), y: mix(mix(a.y, b.y, t), mix(b.y, c.y, t), t) };
}

export function CartFlight({ bag }: { bag: RefObject<HTMLSpanElement | null> }) {
  const layer = useRef<HTMLDivElement>(null);
  const plane = useRef<SVGGElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const reduced = useReducedMotion();
  const pathname = usePathname();

  useEffect(() => {
    let stop: (() => void) | undefined;
    const cancel = () => {
      stop?.(); stop = undefined;
      if (layer.current?.matches(":popover-open")) layer.current.hidePopover();
      if (bag.current) { bag.current.style.transform = ""; bag.current.style.opacity = ""; }
    };
    function receive() {
      const icon = bag.current;
      if (!icon) return;
      icon.dataset.receiving = "true";
      const controls = animate(icon, reduced ? { opacity: [1, .45, 1] } : { scale: [1, 1.14, 1] }, {
        duration: .25, ease: "easeInOut", onComplete: () => { delete icon.dataset.receiving; cancel(); },
      });
      stop = () => { controls.stop(); delete icon.dataset.receiving; };
    }
    const launch = (event: Event) => {
      cancel();
      const source = (event as CustomEvent<HTMLElement>).detail;
      const target = bag.current;
      if (!source?.isConnected || !target || !layer.current || !plane.current || !trail.current) return;
      if (reduced) { receive(); return; }
      const start = source.getBoundingClientRect();
      const end = target.getBoundingClientRect();
      const clampX = (x: number) => Math.max(22, Math.min(innerWidth - 22, x));
      const a = { x: clampX(start.x + start.width / 2), y: Math.max(22, Math.min(innerHeight - 22, start.y + start.height / 2)) };
      const c = { x: end.x + end.width / 2, y: end.y + end.height / 2 };
      const bend = Math.min(150, Math.max(55, Math.abs(c.y - a.y) * .24));
      const b = { x: clampX((a.x + c.x) / 2 - bend), y: Math.max(24, Math.min(a.y, c.y) + (a.y - c.y) * .16) };
      const path = trail.current;
      const aircraft = plane.current;
      path.setAttribute("d", `M${a.x},${a.y} Q${b.x},${b.y} ${c.x},${c.y}`);
      path.style.opacity = "0";
      layer.current.showPopover();
      const update = (t: number) => {
        const p = point(a, b, c, t);
        const angle = Math.atan2(mix(b.y - a.y, c.y - b.y, t), mix(b.x - a.x, c.x - b.x, t)) * 180 / Math.PI;
        const scale = t < .78 ? mix(.72, 1, Math.min(1, t * 5)) : mix(1, .12, (t - .78) / .22);
        aircraft.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${angle}) scale(${scale})`);
        aircraft.style.opacity = String(t > .9 ? (1 - t) * 10 : Math.min(1, t * 12));
        path.style.strokeDasharray = `${Math.min(.17, t)} 1`;
        path.style.strokeDashoffset = String(-Math.max(0, t - .17));
        path.style.opacity = String(Math.sin(Math.PI * t) * .5);
      };
      update(0);
      const controls = animate(0, 1, { duration: .75, ease: [.32, .05, .38, 1], onUpdate: update, onComplete: receive });
      stop = () => controls.stop();
    };
    window.addEventListener(CART_FLIGHT_EVENT, launch);
    window.addEventListener("resize", cancel);
    window.addEventListener("scroll", cancel, true);
    window.visualViewport?.addEventListener("resize", cancel);
    return () => {
      cancel();
      window.removeEventListener(CART_FLIGHT_EVENT, launch);
      window.removeEventListener("resize", cancel);
      window.removeEventListener("scroll", cancel, true);
      window.visualViewport?.removeEventListener("resize", cancel);
    };
  }, [bag, pathname, reduced]);

  return <div ref={layer} popover="manual" className="cart-flight" aria-hidden="true">
    <svg className="cart-flight-canvas" width="100%" height="100%" fill="none">
      <path ref={trail} pathLength="1" stroke="var(--force-taupe)" strokeWidth="1.25" strokeLinecap="round" />
      <g ref={plane} className="cart-flight-plane">
        <path d="M22 0 -18-14 -9 1 -18 14Z" fill="var(--force-cream)" stroke="var(--force-taupe-deep)" strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M22 0 -9 1 -18 14 -3 5Z" fill="var(--force-sand)" fillOpacity=".65" stroke="var(--force-taupe-deep)" strokeWidth=".8" strokeLinejoin="round" />
        <path d="M-9 1 22 0 -3 5" stroke="var(--force-taupe-deep)" strokeWidth=".8" />
      </g>
    </svg>
  </div>;
}
