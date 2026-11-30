import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import {
  MessageSquare,
  X,
  Send,
  ArrowRight,
  Minimize2,
  Maximize2,
  Trash2
} from 'lucide-react';

function renderInlineFormatting(line) {
  // Parse **bold** and `code` tokens cleanly into JSX
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx} className="font-semibold text-slate-900">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={idx} className="px-1 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedMessage({ text }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed.startsWith('- ')) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="text-slate-400 mt-1 text-[10px]">•</span>
              <span className="flex-1">{renderInlineFormatting(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <div key={i}>{renderInlineFormatting(trimmed)}</div>;
      })}
    </div>
  );
}

const INITIAL_MESSAGE = {
  id: "init",
  sender: "ai",
  text: "Hello. I am **CargoAI**, connected directly to your live shipment database and prediction engine. Ask about risk exposure, predicted ETAs, customs holds, or overdue tasks.",
  suggestions: [
    "Which shipments are at high risk?",
    "Which shipments are likely to be delayed?",
    "Show all pending customs approvals.",
    "What is the predicted ETA of CG-2026-001?",
    "What should I prioritize today?"
  ],
  actions: []
};

export default function CargoAIChat() {
  const { isChatOpen, setIsChatOpen, currentRole, selectedShipmentId, navigateToShipment, notify } = useApp();
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isChatOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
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

      setMessages(prev => [
        ...prev,
        {
          id: String(Date.now() + 1),
          sender: "ai",
          text: data.reply,
          suggestions: data.suggestions || [],
          actions: data.actions || [],
          source: data.data_source
        }
      ]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          id: String(Date.now() + 1),
          sender: "ai",
          text: "Unable to query database records right now. Please verify the backend API is running.",
          suggestions: ["Which shipments are at high risk?"],
          actions: []
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAction = (action) => {
    if (action.action_type === "NAVIGATE_SHIPMENT_AI" || action.action_type === "NAVIGATE_SHIPMENT") {
      navigateToShipment(action.target_id, "shipment-detail");
      if (action.action_type === "NAVIGATE_SHIPMENT_AI") {
        notify("Shipment Loaded", `Opened AI risk inspection for ${action.target_id}.`, "info");
      }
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
      {!isChatOpen && (
        <button
          onClick={() => setIsChatOpen(true)}
          className="fixed bottom-5 right-5 z-40 bg-[#0B1B32] hover:bg-[#162D4D] text-white px-4 py-2.5 rounded-lg shadow-lg border border-slate-700/60 flex items-center gap-2.5 transition-colors select-none"
        >
          <MessageSquare className="w-4 h-4 text-blue-400" />
          <span className="font-semibold text-xs">Ask CargoAI</span>
        </button>
      )}

      {isChatOpen && (
        <div
          className={`fixed bottom-5 right-5 z-50 bg-white rounded-lg shadow-2xl border border-slate-300 flex flex-col overflow-hidden transition-all duration-150 ${
            isExpanded ? "w-[620px] h-[680px]" : "w-[410px] h-[540px]"
          }`}
        >
          {/* Header */}
          <div className="bg-[#0B1B32] text-white px-4 py-3 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm">CargoAI Assistant</span>
                <span className="text-[10px] bg-slate-800 text-emerald-300 border border-slate-700 px-1.5 py-0.5 rounded font-mono">
                  DB Connected
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Viewing as {currentRole.id} ({currentRole.name})
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setMessages([INITIAL_MESSAGE])}
                className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                title="Clear conversation"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                title={isExpanded ? "Compact view" : "Expand view"}
              >
                {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => setIsChatOpen(false)}
                className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#F8FAFC]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`px-3.5 py-2.5 rounded-lg max-w-[90%] text-xs leading-relaxed ${
                    msg.sender === "user"
                      ? "bg-[#1D4ED8] text-white"
                      : "bg-white text-slate-700 border border-slate-200"
                  }`}
                >
                  {msg.sender === "user" ? msg.text : <FormattedMessage text={msg.text} />}
                </div>

                {msg.actions && msg.actions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2 max-w-[90%]">
                    {msg.actions.map((act, i) => (
                      <button
                        key={i}
                        onClick={() => handleAction(act)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-blue-200 text-blue-700 hover:bg-blue-50 text-[11px] font-medium transition-colors"
                      >
                        <span>{act.label}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                )}

                {msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2 max-w-[95%]">
                    {msg.suggestions.map((sug, i) => (
                      <button
                        key={i}
                        onClick={() => handleSend(sug)}
                        className="text-[11px] bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 px-2.5 py-1 rounded-md transition-colors text-left"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-slate-500 text-xs inline-block">
                Querying records...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
            <input
              type="text"
              placeholder="Ask about shipments, ETAs, customs, or tasks..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              className="flex-1 bg-[#F8FAFC] border border-slate-300 rounded-md px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
            <button
              onClick={() => handleSend()}
              disabled={isLoading || !inputText.trim()}
              className="bg-[#1D4ED8] hover:bg-blue-800 disabled:opacity-50 text-white px-3 py-1.5 rounded-md transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
