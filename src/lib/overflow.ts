export interface BoxSize {
  width: number;
  height: number;
}

export type OverflowStatus = "ok" | "grew" | "overflow" | "truncation-risk";

export interface OverflowResult {
  status: OverflowStatus;
  widthDelta: number;
  heightDelta: number;
  reason: string;
}

// Heuristic, honest about it: Figma does not expose a direct "text is
// clipped" flag, so we compare the box before and after replacement.
// - textAutoResize NONE: box is fixed, longer text can clip silently.
//   We flag when the replacement is much longer than the original.
// - WIDTH_AND_HEIGHT / HEIGHT: box grows, which can break the layout
//   around it. We flag growth beyond a small tolerance.
export function assessOverflow(
  before: BoxSize,
  after: BoxSize,
  autoResize: string,
  originalLength: number,
  replacementLength: number
): OverflowResult {
  const widthDelta = Math.round((after.width - before.width) * 10) / 10;
  const heightDelta = Math.round((after.height - before.height) * 10) / 10;
  const lengthRatio = originalLength > 0 ? replacementLength / originalLength : 1;

  if (autoResize === "NONE") {
    if (lengthRatio >= 1.6) {
      return {
        status: "truncation-risk", widthDelta, heightDelta,
        reason: "Fixed size text box, replacement is " + Math.round(lengthRatio * 100) + "% of original length. Likely clipped.",
      };
    }
    if (lengthRatio >= 1.25) {
      return {
        status: "overflow", widthDelta, heightDelta,
        reason: "Fixed size text box, replacement is longer than the original. Check for clipping.",
      };
    }
    return { status: "ok", widthDelta, heightDelta, reason: "Fits the fixed box." };
  }

  if (heightDelta > 4 || widthDelta > 24) {
    return {
      status: "grew", widthDelta, heightDelta,
      reason: "Text box grew by " + widthDelta + " x " + heightDelta + " px. Check the layout around it.",
    };
  }
  return { status: "ok", widthDelta, heightDelta, reason: "No meaningful growth." };
}
