// @ts-nocheck
import {
  Client,
  StreamableHTTPClientTransport
} from "@modelcontextprotocol/client";

const MCP_URL = "http://127.0.0.1:8000/mcp/";

let client = null;
let connecting = null;

export async function connectMCP() {
  if (client) return client;

  if (!connecting) {
    connecting = (async () => {
      const mcp = new Client({
        name: "privacy-browser-agent",
        version: "1.0.0"
      });

      const transport = new StreamableHTTPClientTransport(
        new URL(MCP_URL)
      );

      await mcp.connect(transport);

      client = mcp;
      return client;
    })().finally(() => {
      connecting = null;
    });
  }

  return connecting;
}

export async function getMCPTools() {
  const mcp = await connectMCP();
  const { tools } = await mcp.listTools();

  return tools;
}

export async function callMCPTool(name, args = {}) {
  const mcp = await connectMCP();

  return await mcp.callTool({
    name,
    arguments: args
  });
}
