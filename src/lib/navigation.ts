export const NAVIGATE_EVENT = "sow:navigate";

export function startRouteChange() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(NAVIGATE_EVENT));
}