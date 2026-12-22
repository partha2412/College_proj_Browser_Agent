import { getPageInfo } from "./getPageInfo.js";
import { getPageContent } from "./getPageContent.js";
import { getInteractiveElements } from "./getInteractiveElements.js";
import { clickElement } from "./clickElement.js";
import { fillInput } from "./fillInput.js";
import { scrollPage } from "./scrollPage.js";
import { pressKey } from "./pressKey.js";
import { wait } from "./wait.js";
import { waitForElement } from "./waitForElement.js";
import { selectOption } from "./selectOption.js";
import { findDOMElements } from "./findDOMElements.js";
import { highlightElement } from "./highlightElement.js";

export const domTools = {
  wait: {
    execute: wait,
    context: "content",
    description: "Wait for a specified duration.",
    inputSchema: {
      type: "object",
      properties: {
        milliseconds: {
          type: "number",
          description: "Duration to wait in milliseconds.",
        },
      },
      required: [],
    },
  },

  wait_for_element: {
    execute: waitForElement,
    context: "content",
    description: "Wait until a visible DOM element appears.",
    inputSchema: {
      type: "object",
      properties: {
        selector: {
          type: "string",
          description: "CSS selector of the element.",
        },
        timeout: {
          type: "number",
          description: "Maximum waiting time in milliseconds.",
        },
      },
      required: ["selector"],
    },
  },
  
  find_elements: {
    execute: findDOMElements,
    context: "content",
    description: "Find DOM elements using optional tag, text, ID, class name, and HTML attribute filters. All supplied filters must match.",
    inputSchema: {
      type: "object",
      properties: {
        tag: {
          type: "string",
          description: "HTML tag name. Defaults to '*'.",
        },
        text: {
          type: "string",
          description: "Text content to search for.",
        },
        id: {
          type: "string",
          description: "Exact element ID.",
        },
        className: {
          type: "string",
          description: "CSS class name to match.",
        },
        attributes: {
          type: "object",
          description: "HTML attributes to match, such as type, name, placeholder, or role.",
          additionalProperties: {
            type: "string",
          },
        },
        exactText: {
          type: "boolean",
          description: "Whether text must match exactly. Defaults to false.",
        },
      },
      required: [],
    },
  },

  highlight_element: {
    execute: highlightElement,
    context: "content",
    description: "Temporarily highlight a DOM element with a fading outline.",
    inputSchema: {
      type: "object",
      properties: {
        elementId: {
          type: "string",
          description: "Identifier or index of the element to highlight.",
        },
        duration: {
          type: "number",
          description: "Highlight duration in milliseconds. Defaults to 2000.",
        },
      },
      required: ["elementId"],
    },
  },

  select_option: {
    execute: selectOption,
    context: "content",
    description: "Select an option from a dropdown.",
    inputSchema: {
      type: "object",
      properties: {
        selector: {
          type: "string",
        },
        value: {
          type: "string",
        },
      },
      required: ["selector", "value"],
    },
  },

  get_page_info: {
    execute: getPageInfo,
    context: "content",
    description: "Get information about the active webpage.",
    inputSchema: {
      type: "object",
      properties: {},
      required: [],
    },
  },

  get_page_content: {
    execute: getPageContent,
    context: "content",
    description: "Extract readable content from the active webpage.",
    inputSchema: {
      type: "object",
      properties: {},
      required: [],
    },
  },

  get_interactive_elements: {
    execute: getInteractiveElements,
    context: "content",
    description: "Get interactive elements from the webpage.",
    inputSchema: {
      type: "object",
      properties: {},
      required: [],
    },
  },

  click_element: {
    execute: clickElement,
    context: "content",
    description: "Click an element on the webpage.",
    inputSchema: {
      type: "object",
      properties: {
        elementId: { type: "string", description: "Element identifier." },
      },
      required: ["elementId"],
    },
  },

  fill_input: {
    execute: fillInput,
    context: "content",
    description: "Fill a webpage input field.",
    inputSchema: {
      type: "object",
      properties: {
        elementId: { type: "string", description: "Input identifier." },
        value: { type: "string", description: "Value to enter." },
      },
      required: ["elementId", "value"],
    },
  },

  scroll_page: {
    execute: scrollPage,
    context: "content",
    description: "Scroll the active webpage.",
    inputSchema: {
      type: "object",
      properties: {
        direction: {
          type: "string",
          enum: ["up", "down"],
          description: "Scroll direction.",
        },
      },
      required: ["direction"],
    },
  },

  press_key: {
    execute: pressKey,
    context: "content",
    description: "Press a keyboard key on the webpage.",
    inputSchema: {
      type: "object",
      properties: {
        key: { type: "string", description: "Key to press." },
      },
      required: ["key"],
    },
  },
};

export function getToolDefinitions() {
  return Object.entries(domTools).map(([name, tool]) => ({
    name,
    description: tool.description,
    inputSchema: tool.inputSchema,
    context: tool.context || "content",
  }));
}

export async function executeTool(name, args = {}, tabInfo = {}) {
  const tool = domTools[name];

  if (!tool) {
    throw new Error(`Unknown tool: ${name}`);
  }

  // console.log("Executing:", name);
  // console.log("Context:", tool.context || "content");

  return await tool.execute(args, tabInfo);
}
