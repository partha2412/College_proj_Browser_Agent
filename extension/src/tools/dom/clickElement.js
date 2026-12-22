
import { getElementById } from "./findDOMElements.js";

export function clickElement({ elementId }) {
  const element = getElementById(elementId);

  if (!element) {
    return { success: false, error: "Element not found" };
  }

  if (element.disabled) {
    return { success: false, error: "Element is disabled" };
  }

  element.click();

  return {
    success: true,
    clicked: element.innerText || element.getAttribute("aria-label"),
  };
}
