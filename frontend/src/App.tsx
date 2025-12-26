import { Bot, Send, Sparkles, Trash2, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import "./App.css";

// Simple utility to generate a random session ID
const generateSessionId = () => Math.random().toString(36).substring(7);

export default function App() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId] = useState(generateSessionId());
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom when messages change
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Initial greeting
  useEffect(() => {
    setMessages([
      {
        sender: "bot",
        text: "Hello! I'm your AI companion. What's on your mind?",
      },
    ]);
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage = input.trim();
    setInput("");

    // Add user message immediately
    setMessages((prev) => [...prev, { sender: "user", text: userMessage }]);
    setIsLoading(true);

    try {
      const response = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: userMessage,
          session_id: sessionId,
        }),
      });

      if (!response.ok) {
        throw new Error("Network response was not ok");
      }

      const data = await response.json();

      // Add bot response
      setMessages((prev) => [...prev, { sender: "bot", text: data.response }]);
    } catch (error) {
      console.error("Error:", error);
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: "Sorry, I had trouble connecting to the server.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = async () => {
    try {
      await fetch("http://localhost:8000/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId }),
      });
      setMessages([
        { sender: "bot", text: "Conversation reset. Let's start over!" },
      ]);
    } catch (error) {
      console.error("Failed to reset:", error);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-base-300 font-sans text-base-content">
      {/* Header */}
      <div className="navbar bg-base-100 shadow-lg z-10">
        <div className="flex-1 gap-2">
          <div className="p-2 bg-primary/10 rounded-full justify-center items-center flex gap-2">
            <Bot className="w-6 h-6 text-primary" />
            <h1 className="text-primary text-xl font-bold">MayGPT</h1>
          </div>
          <div className="ml-4 justify-center items-center flex flex-col">
            <p className="text-xs text-base-content/60">Session: {sessionId}</p>
          </div>
        </div>
        <div className="flex-none">
          <button
            onClick={handleReset}
            className="btn btn-ghost btn-circle text-error tooltip tooltip-bottom"
            data-tip="Reset Chat"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="max-w-3xl mx-auto w-full pb-4">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`chat ${
                msg.sender === "user" ? "chat-end" : "chat-start"
              }`}
            >
              <div className="chat-image avatar placeholder">
                <div
                  className={`w-10 rounded-full flex justify-center items-center ${
                    msg.sender === "user"
                      ? "bg-secondary text-secondary-content"
                      : "bg-primary text-primary-content"
                  }`}
                >
                  {msg.sender === "user" ? (
                    <User size={20} />
                  ) : (
                    <Bot size={20} />
                  )}
                </div>
              </div>
              <div className="chat-header opacity-50 text-xs mb-1">
                {msg.sender === "user" ? "You" : "AI Assistant"}
              </div>
              <div
                className={`chat-bubble ${
                  msg.sender === "user"
                    ? "chat-bubble-secondary"
                    : "chat-bubble-primary"
                } shadow-sm`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="chat chat-start">
              <div className="chat-image avatar placeholder">
                <div className="w-10 rounded-full bg-primary text-primary-content">
                  <Bot size={20} />
                </div>
              </div>
              <div className="chat-bubble chat-bubble-primary bg-opacity-50">
                <span className="loading loading-dots loading-md"></span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="bg-base-100 p-4 shadow-lg border-t border-base-200">
        <div className="max-w-3xl mx-auto w-full">
          <form onSubmit={handleSend} className="flex gap-2 items-center">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message..."
              className="input input-bordered input-primary w-full focus:outline-none"
              disabled={isLoading}
            />
            <button
              type="submit"
              className="btn btn-primary btn-circle shadow-md"
              disabled={isLoading || !input.trim()}
            >
              {isLoading ? (
                <span className="loading loading-spinner loading-sm"></span>
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </form>
          <div className="text-center mt-2 bg-primary/10 rounded-lg p-2 flex flex-col gap-1">
            <span className="text-xs text-base-content/40 flex items-center justify-center gap-1">
              Created by <a target="blank" href="https://linktr.ee/kaushiktambe95">Kaushik Tambe</a>
            </span>
            <span className="text-xs text-base-content/40 flex items-center justify-center gap-1">
              <Sparkles className="w-3 h-3" /> Powered by PersonaGPT
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
