
import { getElementById } from "./findDOMElements.js";

export function fillInput({ elementId, value }) {
  const element = getElementById(elementId);

  if (!element) {
    return { success: false, error: "Input not found" };
  }

  if (element.disabled || element.readOnly) {
    return { success: false, error: "Input unavailable" };
  }

  if (
    !(element instanceof HTMLInputElement) &&
    !(element instanceof HTMLTextAreaElement)
  ) {
    return { success: false, error: "Element is not a text input" };
  }

  const setter = Object.getOwnPropertyDescriptor(
    Object.getPrototypeOf(element),
    "value"
  )?.set;

  setter.call(element, value);

  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));

  return { success: true, value };
}
