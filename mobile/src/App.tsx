import { Bot, Send, Trash2, Cpu, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function App() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([{ sender: "bot", text: "Initializing May's core..." }]);
  const [isLoading, setIsLoading] = useState(false);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [progress, setProgress] = useState(0);
  
  const worker = useRef<Worker | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll logic
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Worker Initialization (Same as before)
  useEffect(() => {
    worker.current = new Worker(new URL("./may.worker.ts", import.meta.url), { type: "module" });
    worker.current.onmessage = (e) => {
      const { type, text, data } = e.data;
      if (type === "progress") setProgress(Math.round(data.progress || 0));
      if (type === "ready") {
        setIsModelLoaded(true);
        setMessages([{ sender: "bot", text: "Hello! I am May. System is online and ready for input." }]);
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
    <div className="flex flex-col h-screen bg-base-300 overflow-hidden" data-theme="night">
      {/* Mobile Top Navigation */}
      <header className="navbar bg-base-100/80 backdrop-blur-md border-b border-white/10 sticky top-0 z-50 px-4">
        <div className="flex-1 items-center gap-3">
          <div className="avatar placeholder">
            <div className="bg-primary text-primary-content rounded-full w-10 ring ring-primary ring-offset-base-100 ring-offset-2">
              <Bot size={22} />
            </div>
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">May GPT</h1>
            <div className="flex items-center gap-1">
              <span className={`badge badge-xs ${isModelLoaded ? 'badge-success' : 'badge-warning animate-pulse'}`}></span>
              <span className="text-[10px] uppercase font-bold opacity-60">
                {isModelLoaded ? 'Local Engine Active' : `Loading Engine ${progress}%`}
              </span>
            </div>
          </div>
        </div>
        <div className="flex-none">
          <button onClick={() => window.location.reload()} className="btn btn-ghost btn-circle btn-sm text-error">
            <Trash2 size={18} />
          </button>
        </div>
      </header>

      {/* Chat Area - Scrollable */}
      <main className="flex-1 overflow-y-auto p-4 space-y-6 pb-24 chat-container">
        {messages.map((msg, i) => (
          <div key={i} className={`chat ${msg.sender === "user" ? "chat-end" : "chat-start"}`}>
            <div className="chat-header opacity-40 text-[10px] mb-1 px-2 uppercase tracking-widest">
              {msg.sender === "user" ? "You" : "May"}
            </div>
            <div className={`chat-bubble shadow-xl text-sm leading-relaxed ${
              msg.sender === "user" 
                ? "chat-bubble-secondary bg-gradient-to-br from-secondary to-purple-700 text-white" 
                : "chat-bubble-primary bg-gradient-to-br from-primary to-blue-800 text-white"
            }`}>
              {msg.text}
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="chat chat-start">
            <div className="chat-bubble chat-bubble-primary opacity-50 flex items-center gap-3">
              <span className="loading loading-dots loading-sm"></span>
              <span className="text-xs italic">Processing tokens...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>

      {/* Mobile Floating Input */}
      <footer className="p-4 bg-transparent fixed bottom-0 w-full z-50">
        <form 
          onSubmit={handleSend} 
          className="flex gap-2 items-center max-w-2xl mx-auto bg-base-200/90 backdrop-blur-lg p-2 rounded-2xl border border-white/5 shadow-2xl"
        >
          <input
            className="input input-ghost w-full focus:bg-transparent focus:outline-none text-sm px-4"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isModelLoaded ? "Ask May anything..." : "System initializing..."}
            disabled={!isModelLoaded || isLoading}
          />
          <button 
            className={`btn btn-primary btn-circle shadow-lg transition-all ${!input.trim() && 'btn-disabled opacity-50'}`}
            disabled={!isModelLoaded || isLoading}
          >
            <Send size={18} />
          </button>
        </form>
        
        {/* Footer Credit */}
        <div className="text-[9px] text-center mt-2 opacity-30 flex justify-center gap-3 items-center uppercase tracking-tighter">
          <span className="flex items-center gap-1"><Cpu size={10}/> GENESIS PROJECT</span>
          <span className="flex items-center gap-1"><Zap size={10}/> ON-DEVICE INFERENCE</span>
        </div>
      </footer>
    </div>
  );
}