export async function waitForElement({
  selector,
  timeout = 10000
}) {
  if (!selector) {
    throw new Error("CSS selector is required");
  }

  timeout = Math.min(Math.max(Number(timeout), 1000), 60000);

  const findElement = () => {
    const element = document.querySelector(selector);

    if (!element) return null;

    const style = getComputedStyle(element);

    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      element.getClientRects().length === 0
    ) {
      return null;
    }

    return element;
  };

  const existing = findElement();

  if (existing) {
    return {
      success: true,
      message: "Element found",
      tagName: existing.tagName
    };
  }

  return new Promise((resolve, reject) => {
    const observer = new MutationObserver(() => {
      const element = findElement();

      if (element) {
        observer.disconnect();
        clearTimeout(timer);

        resolve({
          success: true,
          message: "Element appeared",
          tagName: element.tagName
        });
      }
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true
    });

    const timer = setTimeout(() => {
      observer.disconnect();
      reject(new Error(`Element not found: ${selector}`));
    }, timeout);
  });
}