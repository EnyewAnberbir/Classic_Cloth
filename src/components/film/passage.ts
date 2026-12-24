/**
 * The hand-over from the film to the showroom. The film sets `active` just before it navigates,
 * and holds its last frame, with the welcome written over it, across the window while the page
 * changes: both live on the body, outside React, so they survive the change. The showroom lets
 * them go once its rooms are on screen, so the reader walks through the door, is welcomed, and is
 * in the showroom, with no blank page between.
 */
export const passage = { active: false };

let held: { picture: HTMLCanvasElement; words: HTMLElement | null } | null = null;
let safety = 0;

/** While the reader goes through the door, the cursor steps out of the picture. */
export function inPassage(on: boolean) {
  document.documentElement.toggleAttribute("data-passage", on);
}

/** True while a frame is held over the window, waiting for the next page to let it go. */
export const holding = () => held !== null;

/**
 * Holds this picture over the whole window until the next page lets it go, and a copy of `words`
 * (an element on screen) exactly where it stands, above the picture.
 */
export function holdFrame(picture: HTMLCanvasElement, words?: HTMLElement | null) {
  letGo(0);
  // The cursor stays out of the picture until the next page lets it go.
  inPassage(true);
  Object.assign(picture.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    objectFit: "cover",
    objectPosition: "top",
    zIndex: "86",
    pointerEvents: "none",
  });
  picture.setAttribute("aria-hidden", "true");
  document.body.appendChild(picture);
  let copy: HTMLElement | null = null;
  if (words) {
    const box = words.getBoundingClientRect();
    copy = words.cloneNode(true) as HTMLElement;
    Object.assign(copy.style, {
      position: "fixed",
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
      margin: "0",
      zIndex: "87",
      pointerEvents: "none",
    });
    copy.setAttribute("aria-hidden", "true");
    document.body.appendChild(copy);
  }
  held = { picture, words: copy };
  // Never leave it up if the next page fails to arrive.
  safety = window.setTimeout(() => letGo(), 12000);
}

/** Fades the held frame away, carrying on forward through it as it goes; the words lift away. */
export function letGo(duration = 1000) {
  clearTimeout(safety);
  inPassage(false);
  const was = held;
  held = null;
  if (!was) return;
  const { picture, words } = was;
  if (!duration) {
    picture.remove();
    words?.remove();
    return;
  }
  const easing = "cubic-bezier(0.65, 0, 0.35, 1)";
  picture
    .animate(
      [
        { opacity: 1, transform: "scale(1)" },
        { opacity: 0, transform: "scale(1.06)" },
      ],
      { duration, easing, fill: "forwards" },
    )
    .finished.finally(() => picture.remove());
  words
    ?.animate(
      [
        { opacity: 1, transform: "translateY(0)", filter: "blur(0px)" },
        { opacity: 0, transform: "translateY(-18px)", filter: "blur(6px)" },
      ],
      { duration: duration * 0.7, easing, fill: "forwards" },
    )
    .finished.finally(() => words.remove());
}
