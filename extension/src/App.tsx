import { useEffect, useState } from "react";
import "./App.css";

type AgentMessage = {
  type: string;
  data: string;
  timestamp?: number;
};

function App() {
  const [status, setStatus] = useState("Waiting for connection...");

  useEffect(() => {
    // Load previously saved status
    chrome.storage.local.get(
      "agentStatus",
      (result: { agentStatus?: AgentMessage }) => {
        if (result.agentStatus) {
          setStatus(result.agentStatus.data);
        }
      },
    );

    // Receive live messages
    const listener = (message: AgentMessage) => {
      if (message.type === "AGENT_UPDATE") {
        setStatus(message.data);
      }
    };

    chrome.runtime.onMessage.addListener(listener);

    return () => {
      chrome.runtime.onMessage.removeListener(listener);
    };
  }, []);

  return (
    <div className="h-100 w-80 flex flex-col gap-4 p-4">
      <h2>Browser Agent</h2>

      <div>
        <p>Agent Status:</p>
        <pre className="whitespace-pre-wrap">{status}</pre>
      </div>
    </div>
  );
}

export default App;
