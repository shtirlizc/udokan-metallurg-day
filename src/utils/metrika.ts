export const METRIKA_ID = 113155978;

type Parameters = Record<string, string | number>;
type Metrika = (id: number, method: string, ...args: unknown[]) => void;

declare global {
  interface Window {
    ym?: Metrika;
  }
}

export function reachGoal(goal: string, parameters: Parameters = {}) {
  // Analytics must never interrupt a link, quiz or video if the tag is blocked.
  try {
    window.ym?.(METRIKA_ID, "reachGoal", goal, {
      [goal]: {
        page_path: location.pathname,
        ...parameters,
      },
    });
  } catch {
    // The site remains usable when analytics is unavailable.
  }
}
