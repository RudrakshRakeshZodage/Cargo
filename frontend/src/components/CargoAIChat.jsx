import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Bot, 
  X, 
  Send, 
  Sparkles, 
  ArrowRight, 
  Database, 
  ShieldAlert, 
  Clock, 
  FileCheck2,
  Minimize2,
  Maximize2
} from 'lucide-react';

export default function CargoAIChat() {
  const { isChatOpen, setIsChatOpen, currentRole, selectedShipmentId, navigateToShipment, notify } = useApp();
  const [messages, setMessages] = useState([
    {
      id: "init",
      sender: "ai",
      text: "Hello! I am **CargoAI**, your logistics intelligence assistant powered by live telemetry and predictive models. How can I assist your operations today?",
      suggestions: [
        "Which shipments are at high risk?",
        "Which shipments are likely to be delayed?",
        "Show all pending customs approvals.",
        "What is the predicted ETA of CG-2026-001?",
        "What should I prioritize today?"
      ],
      actions: []
    }
  ]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isChatOpen) {
      scrollToBottom();
    }
  }, [messages, isChatOpen]);

  const handleSend = async (queryText) => {
    const textToSend = queryText || inputText;
    if (!textToSend.trim() || isLoading) return;

    const userMsg = {
      id: String(Date.now()),
      sender: "user",
      text: textToSend
    };
    setMessages(prev => [...prev, userMsg]);
    setInputText("");
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          user_role: currentRole.id,
          shipment_id: selectedShipmentId
        })
      });

      if (!res.ok) throw new Error("Chat request failed");
      const data = await res.json();

      const aiMsg = {
        id: String(Date.now() + 1),
        sender: "ai",
        text: data.reply,
        suggestions: data.suggestions || [],
        actions: data.actions || [],
        source: data.data_source
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          id: String(Date.now() + 1),
          sender: "ai",
          text: "⚠️ Unable to query database records at this moment. Please verify backend connection.",
          suggestions: ["Which shipments are at high risk?"],
          actions: []
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAction = (action) => {
    if (action.action_type === "NAVIGATE_SHIPMENT_AI") {
      navigateToShipment(action.target_id, "shipment-detail");
      notify("Shipment AI Analysis Opened", `Inspecting AI model parameters for ${action.target_id}`, "info");
      setIsChatOpen(false);
    } else if (action.action_type === "NAVIGATE_SHIPMENT") {
      navigateToShipment(action.target_id, "shipment-detail");
      setIsChatOpen(false);
    } else if (action.action_type === "NAVIGATE_DOCS") {
      navigateToShipment(action.target_id, "documents");
      setIsChatOpen(false);
    } else if (action.action_type === "NAVIGATE_TASKS") {
      navigateToShipment(action.target_id, "tasks");
      setIsChatOpen(false);
    }
  };

  return (
    <>
      {/* Floating Toggle Button */}
      {!isChatOpen && (
        <button
          onClick={() => setIsChatOpen(true)}
          className="fixed bottom-6 right-6 z-40 bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white p-3.5 rounded-2xl shadow-xl shadow-blue-600/30 flex items-center gap-2.5 transition-all transform hover:scale-105 active:scale-95 group select-none"
        >
          <div className="relative">
            <Bot className="w-5 h-5 text-white" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 absolute -top-1 -right-1 ring-2 ring-blue-600 animate-pulse"></span>
          </div>
          <span className="font-semibold text-xs tracking-tight pr-1">CargoAI Assistant</span>
        </button>
      )}

      {/* Chat Window */}
      {isChatOpen && (
        <div className={`fixed bottom-6 right-6 z-50 bg-white rounded-2xl shadow-2xl border border-[#CBD5E1] flex flex-col overflow-hidden transition-all duration-200 ${
          isExpanded ? "w-[650px] h-[720px]" : "w-[420px] h-[580px]"
        }`}>
          {/* Header */}
          <div className="bg-[#0A192F] text-white p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-blue-300">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm">CargoAI Intelligence</span>
                  <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-1.5 py-0.2 rounded font-mono">LIVE DB</span>
                </div>
                <p className="text-[10px] text-slate-300">Context: {currentRole.name} ({currentRole.id})</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                title={isExpanded ? "Collapse" : "Expand"}
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setIsChatOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#F8FAFC]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`p-3.5 rounded-2xl max-w-[88%] text-xs leading-relaxed whitespace-pre-line shadow-xs ${
                    msg.sender === "user"
                      ? "bg-blue-600 text-white rounded-br-none"
                      : "bg-white text-slate-800 border border-[#E2E8F0] rounded-bl-none"
                  }`}
                >
                  {msg.text}
                </div>

                {/* Linked Actions (if any) */}
                {msg.actions && msg.actions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2 max-w-[88%]">
                    {msg.actions.map((act, i) => (
                      <button
                        key={i}
                        onClick={() => handleAction(act)}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 text-[11px] font-semibold transition-colors"
                      >
                        <span>{act.label}</span>
                        <ArrowRight className="w-3 h-3 text-blue-500" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Chips / Suggestions */}
                {msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2.5 max-w-[95%]">
                    {msg.suggestions.map((sug, i) => (
                      <button
                        key={i}
                        onClick={() => handleSend(sug)}
                        className="text-[10px] font-medium bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 px-2.5 py-1 rounded-full shadow-xs transition-colors flex items-center gap-1"
                      >
                        <Sparkles className="w-2.5 h-2.5 text-blue-500" />
                        <span>{sug}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex items-center gap-2 p-3 bg-white border border-[#E2E8F0] rounded-2xl rounded-bl-none w-28 text-slate-500 text-xs">
                <div className="w-2 h-2 rounded-full bg-blue-600 animate-bounce"></div>
                <div className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:0.2s]"></div>
                <div className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:0.4s]"></div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Footer Input */}
          <div className="p-3 bg-white border-t border-[#E2E8F0] flex items-center gap-2">
            <input
              type="text"
              placeholder="Ask CargoAI (e.g., 'Which shipments are delayed?')..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              className="flex-1 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3.5 py-2 text-xs text-[#0A192F] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
            <button
              onClick={() => handleSend()}
              disabled={isLoading || !inputText.trim()}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white p-2 rounded-xl transition-colors shadow-sm"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
