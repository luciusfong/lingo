import { useEffect, useState } from "react";
import { isNative } from "./speech";

/** True on phones, tablets and touch-screen or pen PCs; the Write tab only makes sense there. */
export function touchCapable(): boolean {
  if (isNative) return true;
  if (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0) return true;
  return typeof matchMedia !== "undefined" && matchMedia("(any-pointer: coarse)").matches;
}

/**
 * Starts from touchCapable() and also turns on the first time a finger or pen
 * touches the page, for devices that don't report touch support up front.
 */
export function useTouchCapable(): boolean {
  const [touch, setTouch] = useState(touchCapable);
  useEffect(() => {
    if (touch) return;
    const on = (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.pointerType === "pen") setTouch(true);
    };
    window.addEventListener("pointerdown", on);
    return () => window.removeEventListener("pointerdown", on);
  }, [touch]);
  return touch;
}
