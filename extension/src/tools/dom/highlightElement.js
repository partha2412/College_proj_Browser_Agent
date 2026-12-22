
import { getElementById } from "./findDOMElements.js";

export function highlightElement({ elementId, duration = 2000 }) {
  const element = getElementById(elementId);

  if (!element) {
    throw new Error("Element not found");
  }

  const originalOutline = element.style.outline;
  element.style.outline = "3px solid red";

  setTimeout(() => {
    element.style.outline = originalOutline;
  }, duration);

  return { success: true, elementId };
}
