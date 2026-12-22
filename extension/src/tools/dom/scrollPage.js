
export function scrollPage({ direction, amount = 500 } = {}) {
  const dir = String(direction ?? "").toLowerCase();

  if (!["up", "down"].includes(dir)) {
    return {
      success: false,
      error: "Invalid direction"
    };
  }

  const delta = dir === "down" ? amount : -amount;

  // Find the largest scrollable element
  const elements = [
    document.scrollingElement,
    ...document.querySelectorAll("*")
  ].filter(Boolean);

  const scrollable = elements
    .filter(el => el.scrollHeight > el.clientHeight + 10)
    .sort((a, b) =>
      (b.scrollHeight - b.clientHeight) -
      (a.scrollHeight - a.clientHeight)
    )[0];

  if (!scrollable) {
    return {
      success: false,
      error: "No scrollable element found"
    };
  }

  scrollable.scrollBy({
    top: delta,
    behavior: "smooth"
  });

  return {
    success: true,
    target: scrollable.tagName,
    amount: delta
  };
}
