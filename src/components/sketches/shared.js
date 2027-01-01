// Small helpers for the drawings.

export const clamp = (value, low = 0, high = 1) =>
  Math.min(Math.max(value, low), high);
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t); // eases in and out

// Everything in the drawing with a data-part, by name.
export const findParts = (svg) =>
  Object.fromEntries(
    [...svg.querySelectorAll("[data-part]")].map((element) => [
      element.dataset.part,
      element,
    ])
  );

export const show = (element, shown) =>
  element.setAttribute("visibility", shown ? "visible" : "hidden");

export const circle = (x, y, radius) =>
  `M${(x - radius).toFixed(1)} ${y.toFixed(1)}` +
  `a${radius} ${radius} 0 1 0 ${2 * radius} 0` +
  `a${radius} ${radius} 0 1 0 ${-2 * radius} 0`;
