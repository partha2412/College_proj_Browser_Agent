
export function getInteractiveElements() {
  const elements = document.querySelectorAll(
    "button, a, input, textarea, select, [role='button']"
  );

  return Array.from(elements).map((el, index) => ({
    id: index,
    tag: el.tagName,
    text: el.textContent?.trim(),
    type: el.getAttribute("type"),
    placeholder: el.getAttribute("placeholder"),
    ariaLabel: el.getAttribute("aria-label"),
    href: el.getAttribute("href"),
    disabled: el.disabled || false
  }));
}

