
const elementMap = new Map();
let nextId = 1;

export function findDOMElements({
  tag = "*",
  text,
  id,
  className,
  attributes = {},
  exactText = false,
} = {}) {
  const elements = [...document.querySelectorAll(tag || "*")];

  return elements
    .filter((el) => {
      const elementText = el.innerText?.trim() || "";

      if (id && el.id !== id) return false;
      if (className && !el.classList.contains(className)) return false;

      if (text) {
        const matches = exactText
          ? elementText === text
          : elementText.toLowerCase().includes(text.toLowerCase());

        if (!matches) return false;
      }

      return Object.entries(attributes).every(
        ([key, value]) => el.getAttribute(key) === value
      );
    })
    .map((el) => {
      const elementId = String(nextId++);
      elementMap.set(elementId, el);

      return {
        elementId,
        tag: el.tagName.toLowerCase(),
        text: el.innerText?.trim().slice(0, 100),
        id: el.id,
        className: el.className,
        placeholder: el.getAttribute("placeholder"),
        type: el.getAttribute("type"),
      };
    });
}

export function getElementById(elementId) {
  return elementMap.get(String(elementId));
}
