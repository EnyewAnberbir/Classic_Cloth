/*
 * The figure's greeting, as the film opens: it turns from the house to the reader, raises a hand
 * and waves them welcome, beckons them on, then turns back to the house and sets off. Times are
 * in seconds from the start of the greeting.
 *
 * Kept apart from ./scene, which draws it, so the page can time its captions without loading
 * the 3D code.
 */

export type Span = readonly [number, number];

// Brisk, so the reader is not kept waiting: the film sets off as the figure turns back.
export const GREET = {
  /** Turning round to face the reader. */
  turn: [0, 0.55],
  /** The right hand up, waving. */
  wave: [0.35, 1.75],
  /** The same hand held out, curling the reader on. */
  beckon: [1.6, 2.9],
  /** Turning back to the house. */
  back: [2.7, 3.3],
  end: 3.3,
} as const;

/** When each line is said, beside the figure's head. */
export const SAY = {
  welcome: [0.45, 1.7],
  come: [1.8, 2.9],
} as const satisfies Record<string, Span>;

export const within = (t: number, [a, b]: Span) => t >= a && t < b;
