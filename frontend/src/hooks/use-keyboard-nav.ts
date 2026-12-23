"use client";

import { useEffect, type KeyboardEvent as ReactKeyboardEvent } from "react";

export function useEscapeKey(onEscape: () => void, active: boolean = true): void {
  useEffect(() => {
    if (!active) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onEscape();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onEscape, active]);
}

export function handleRovingListKeyDown(
  event: ReactKeyboardEvent<HTMLElement>,
  currentIndex: number,
  totalItems: number,
  onSelectIndex: (nextIndex: number) => void
): void {
  if (totalItems <= 0) return;
  if (event.key === "ArrowDown" || event.key === "ArrowRight") {
    event.preventDefault();
    onSelectIndex((currentIndex + 1) % totalItems);
  } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
    event.preventDefault();
    onSelectIndex((currentIndex - 1 + totalItems) % totalItems);
  } else if (event.key === "Home") {
    event.preventDefault();
    onSelectIndex(0);
  } else if (event.key === "End") {
    event.preventDefault();
    onSelectIndex(totalItems - 1);
  }
}
