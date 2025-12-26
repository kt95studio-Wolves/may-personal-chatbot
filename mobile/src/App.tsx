import { Bot, Cpu, Send, Trash2, User, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function App() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    { sender: "bot", text: "Initializing May's core..." },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [progress, setProgress] = useState(0);

  const worker = useRef<Worker | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    worker.current = new Worker(new URL("./may.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current.onmessage = (e) => {
      const { type, text, data } = e.data;
      if (type === "progress") setProgress(Math.round(data.progress || 0));
      if (type === "ready") {
        setIsModelLoaded(true);
        setMessages([
          {
            sender: "bot",
            text: "Hello! I am May. System is online and ready for input.",
          },
        ]);
      }
      if (type === "response") {
        setMessages((prev) => [...prev, { sender: "bot", text }]);
        setIsLoading(false);
      }
    };
    worker.current.postMessage({ type: "load" });
    return () => worker.current?.terminate();
  }, []);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !isModelLoaded) return;
    const userMsg = input.trim();
    setMessages((prev) => [...prev, { sender: "user", text: userMsg }]);
    setInput("");
    setIsLoading(true);
    worker.current?.postMessage({ type: "chat", text: userMsg });
  };

  return (
    <div
      className="flex flex-col h-[100dvh] bg-base-300 overflow-hidden font-sans"
      data-theme="night"
    >
      {/* Mobile Top Navigation */}
      <header
        className="navbar bg-base-100/70 backdrop-blur-xl border-b border-white/5 sticky top-0 z-50 px-4 pt-safe"
        style={{ paddingTop: "var(--safe-top)" }}
      >
        <div className="flex-1 gap-3 justify-start flex items-center">
          <div className="avatar">
            <div className="w-10 rounded-xl ring ring-primary/20 bg-primary/10 flex items-center justify-center">
              <Bot className="text-primary" size={24} />
            </div>
          </div>
          <div className="flex flex-col">
            <h1 className="text-sm font-black tracking-tight leading-none">
              MAY_GPT v1.0
            </h1>
            <div className="flex items-center gap-2 mt-1">
              {!isModelLoaded ? (
                <progress
                  className="progress progress-primary w-20 h-1"
                  value={progress}
                  max="100"
                ></progress>
              ) : (
                <div className="flex items-center gap-1">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
                  </span>
                  <span className="text-[10px] font-bold opacity-50 tracking-tighter uppercase">
                    Neural Link Active
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex-none">
          <button
            onClick={() => window.location.reload()}
            className="btn btn-ghost btn-circle btn-sm"
          >
            <Trash2
              size={18}
              className="opacity-50 hover:text-error transition-colors"
            />
          </button>
        </div>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide px-safe">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`chat ${
              msg.sender === "user" ? "chat-end" : "chat-start"
            } animate-in fade-in slide-in-from-bottom-2 duration-300`}
          >
            <div className="chat-image avatar">
              <div className="w-8 rounded-lg bg-base-200 flex items-center justify-center border border-white/10">
                {msg.sender === "user" ? (
                  <User size={14} />
                ) : (
                  <Bot size={14} className="text-primary" />
                )}
              </div>
            </div>
            <div className="chat-header opacity-50 text-[10px] mb-1 font-mono uppercase">
              {msg.sender}
            </div>
            <div
              className={`chat-bubble min-h-0 text-[13px] leading-relaxed shadow-sm ${
                msg.sender === "user"
                  ? "chat-bubble-secondary text-secondary-content font-medium"
                  : "chat-bubble-primary text-primary-content"
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="chat chat-start">
            <div className="chat-bubble chat-bubble-primary bg-primary/20 flex items-center gap-3">
              <span className="loading loading-dots loading-xs"></span>
              <span className="text-[11px] font-mono animate-pulse uppercase tracking-widest">
                Inference...
              </span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} className="h-28" />{" "}
        {/* Spacer for floating footer */}
      </main>

      {/* Mobile Floating Input */}
      <footer
        className="fixed bottom-0 left-0 right-0 p-4 pb-safe bg-gradient-to-t from-base-300 via-base-300/90 to-transparent"
        style={{ paddingBottom: "calc(var(--safe-bottom) + 1rem)" }}
      >
        <div className="max-w-2xl mx-auto">
          <form
            onSubmit={handleSend}
            className="flex gap-2 items-center bg-base-100 p-1.5 rounded-2xl border border-white/10 shadow-2xl focus-within:border-primary/50 transition-all"
          >
            <input
              className="input input-ghost flex-1 focus:bg-transparent focus:outline-none text-sm h-10 px-3"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isModelLoaded
                  ? "Send a message..."
                  : `Downloading Core (${progress}%)`
              }
              disabled={!isModelLoaded || isLoading}
            />
            <button
              type="submit"
              className={`btn btn-primary btn-square btn-sm rounded-xl transition-all ${
                (!input.trim() || isLoading) && "btn-disabled opacity-30"
              }`}
              disabled={!isModelLoaded || isLoading}
            >
              <Send size={16} />
            </button>
          </form>

          <div className="flex justify-center gap-4 mt-3">
            <div className="flex items-center gap-1.5 opacity-20 group">
              <Cpu
                size={10}
                className="group-hover:text-primary transition-colors"
              />
              <span className="text-[8px] font-bold tracking-[0.2em] uppercase">
                Edge Computing
              </span>
            </div>
            <div className="flex items-center gap-1.5 opacity-20 group">
              <Zap
                size={10}
                className="group-hover:text-warning transition-colors"
              />
              <span className="text-[8px] font-bold tracking-[0.2em] uppercase">
                0ms Latency
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
