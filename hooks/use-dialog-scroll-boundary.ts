import { useEffect, type RefObject } from "react";

// Keep page geometry and scroll position while the modal owns scrolling.
export function useDialogScrollBoundary(
  ref: RefObject<HTMLDialogElement | null>,
  open: boolean,
) {
  useEffect(() => {
    if (!open || !ref.current) return;
    const root = document.documentElement;
    const header = document.querySelector<HTMLElement>(".site-header");
    const previousOverflow = root.style.overflow;
    const previousPadding = root.style.paddingRight;
    const previousHeaderInset = header?.style.insetInlineEnd ?? "";
    const gutter = window.innerWidth - root.clientWidth;
    if (gutter > 0) {
      root.style.paddingRight = `${parseFloat(getComputedStyle(root).paddingRight) + gutter}px`;
      if (header) header.style.insetInlineEnd = `${gutter}px`;
    }
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previousOverflow;
      root.style.paddingRight = previousPadding;
      if (header) header.style.insetInlineEnd = previousHeaderInset;
    };
  }, [open, ref]);
}
