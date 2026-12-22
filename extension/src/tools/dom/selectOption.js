export async function selectOption({
  selector,
  value
}) {
  const element = document.querySelector(selector);

  if (!element) {
    throw new Error("Dropdown not found");
  }

  if (!(element instanceof HTMLSelectElement)) {
    throw new Error("Element is not a select dropdown");
  }

  const option = Array.from(element.options).find(
    (option) => option.value === String(value)
  );

  if (!option) {
    throw new Error(`Option not found: ${value}`);
  }

  element.value = String(value);

  element.dispatchEvent(
    new Event("input", { bubbles: true })
  );

  element.dispatchEvent(
    new Event("change", { bubbles: true })
  );

  return {
    success: true,
    selectedValue: element.value,
    selectedText: option.textContent.trim()
  };
}