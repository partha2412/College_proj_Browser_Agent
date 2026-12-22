
export function pressKey({ key }) {
  document.activeElement?.dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      bubbles: true
    })
  );

  return { success: true };
}
