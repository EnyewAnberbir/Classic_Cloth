/**
 * The hand-over from the film to the showroom. As the camera passes through the door, the film
 * holds the frame then on screen across the window and navigates, setting `active`: the frame
 * lives on the body, outside React, so it survives the change. It keeps pushing forward, as the
 * camera was, and the showroom dissolves it once its rooms are on screen, so the reader walks
 * through the door straight into the showroom, with no stop and no blank page between.
 */
export const passage = { active: false };

let held: HTMLCanvasElement | null = null;
let safety = 0;

const EASING = "cubic-bezier(0.65, 0, 0.35, 1)";

/** While the reader goes through the door, the cursor steps out of the picture. */
export function inPassage(on: boolean) {
  document.documentElement.toggleAttribute("data-passage", on);
}

/** True while a frame is held over the window, waiting for the next page to let it go. */
export const holding = () => held !== null;

/** Holds this picture over the whole window until the next page lets it go. */
export function holdFrame(picture: HTMLCanvasElement) {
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
  held = picture;
  // Carry the camera's move on, easing off, through the showroom's arrival and the dissolve. A
  // transform animation runs on the compositor, so it stays smooth while the showroom is built.
  picture.animate([{ transform: "scale(1)" }, { transform: "scale(1.1)" }], {
    duration: 3000,
    easing: "cubic-bezier(0.2, 0.55, 0.35, 1)",
    fill: "forwards",
  });
  // Never leave it up if the next page fails to arrive.
  safety = window.setTimeout(() => letGo(), 12000);
}

/** Fades the held frame away; its push forward carries on through the fade, one unbroken move. */
export function letGo(duration = 1000) {
  clearTimeout(safety);
  const el = held;
  held = null;
  if (!el || !duration) {
    el?.remove();
    inPassage(false);
    return;
  }
  // The cursor comes back once the picture has gone, not over it, unless another frame is held by then.
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration, easing: EASING, fill: "forwards" }).finished.finally(
    () => {
      el.remove();
      if (!held) inPassage(false);
    },
  );
}
