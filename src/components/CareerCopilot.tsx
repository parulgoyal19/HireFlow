import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { 
  Bot, Sparkles, Send, Copy, Check, Trash2, 
  User, ChevronDown, Maximize2, Minimize2, AlertCircle, X
} from 'lucide-react';
import type { ChatMessage, CopilotContext } from '../types';
import { API_BASE_URL } from '../config';

interface CareerCopilotProps {
  context?: CopilotContext;
}

const getTabBadge = (screen?: string) => {
  switch (screen) {
    case 'interview':
      return { label: 'Interview Mode', color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' };
    case 'analyzer':
      return { label: 'ATS Mode', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' };
    case 'dashboard':
      return { label: 'Dashboard Mode', color: 'text-blue-400 bg-blue-500/10 border-blue-500/30' };
    case 'history':
      return { label: 'History Mode', color: 'text-purple-400 bg-purple-500/10 border-purple-500/30' };
    default:
      return { label: 'Career Mode', color: 'text-zinc-300 bg-zinc-800 border-zinc-700' };
  }
};

const getTabPrompts = (screen?: string, context?: CopilotContext) => {
  const role = context?.targetRole || 'Software Professional';
  switch (screen) {
    case 'interview':
      return [
        { label: '🎙️ STAR Method Guide', prompt: `How do I structure technical and behavioral interview answers using the STAR method (Situation, Task, Action, Result)? Give a sample answer for a ${role}.` },
        { label: '⚡ Tricky Questions Tips', prompt: 'How should I answer when an interviewer asks about a technology or scenario I have never encountered before?' },
        { label: '💡 Top 3 Interview Mistakes', prompt: 'What are the top 3 mistakes candidates make during technical and behavioral mock interviews?' },
        { label: '🚀 Pre-Interview Checklist', prompt: 'Give me a fast 2-minute mental checklist and confidence boost before answering my mock interview questions.' },
      ];
    case 'analyzer':
      return [
        { label: '📈 Boost ATS to 85%+', prompt: `My ATS match is currently ${context?.latestScore ? `${context.latestScore}%` : 'moderate'}. What are the fastest 3 changes I can make to get it above 85%?` },
        { label: '✍️ Add Missing Keywords', prompt: 'How should I weave missing technical keywords into my existing projects without sounding keyword-stuffed?' },
        { label: '⭐ Bullet Optimizer', prompt: 'Take one of my project bullets and rewrite it using strong action verbs, quantifiable metrics, and modern industry terminology.' },
        { label: '📋 Parser Audit', prompt: 'Review my resume formatting and tell me what automated ATS screeners might struggle to parse.' },
      ];
    case 'dashboard':
      return [
        { label: '💼 Recruiter Follow-up', prompt: 'I have active applications in my job tracker. What is the optimal follow-up timeline and message strategy for recruiters?' },
        { label: '🎯 Target Role Match', prompt: `Based on my current resume skills and projects, what job roles and seniority levels am I best positioned to apply for right now?` },
        { label: '✨ High-Demand Skills', prompt: `Which 3 modern technologies or skills would increase my market value and hiring demand the most for a ${role}?` },
        { label: '✉️ Cold LinkedIn DM', prompt: 'Draft a short, compelling 3-sentence LinkedIn message I can send to hiring managers for open positions.' },
      ];
    case 'history':
      return [
        { label: '📊 Analyze My Trajectory', prompt: 'Review my performance history across ATS scans and interviews. What is my biggest area for improvement?' },
        { label: '🚀 30s Elevator Pitch', prompt: `Draft a punchy, confident 30-second interview elevator pitch summarizing my background as a ${role}.` },
        { label: '✨ Skills to Prioritize', prompt: `Based on my resume and target role (${role}), what are the top 3 skills I should prioritize learning next, and why?` },
      ];
    default:
      return [
        { label: '✨ Skills to Learn', prompt: `Based on my resume and target role (${role}), what are the top 3-4 skills I should prioritize learning next, and why?` },
        { label: '📈 Boost ATS Score', prompt: 'Why is my ATS match score where it is, and what specific changes can I make to increase it?' },
        { label: '🎯 Improve a Bullet', prompt: 'Can you show me how to rewrite my project or experience bullet points using the STAR method with quantifiable metrics?' },
        { label: '🚀 30s Elevator Pitch', prompt: `Draft a punchy, confident 30-second interview elevator pitch summarizing my background as a ${role}.` },
      ];
  }
};

const formatMarkdown = (text: string): string => {
  if (!text) return '';
  return text
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '')
    .replace(/\\t/g, '  ');
};

export const CareerCopilot: React.FC<CareerCopilotProps> = ({ context }) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [input, setInput] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState<boolean>(false);
  const [isContextActive, setIsContextActive] = useState<boolean>(() => {
    return localStorage.getItem('hireflow_copilot_context_active') !== 'false';
  });

  // Dynamic Tab-aware indicators & action prompts
  const tabBadge = getTabBadge(context?.currentScreen);
  const activePrompts = getTabPrompts(context?.currentScreen, context);

  // Load chat messages from localStorage
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem('hireflow_copilot_messages');
      if (saved) {
        const parsed: ChatMessage[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(m => ({
            ...m,
            content: formatMarkdown(m.content)
          }));
        }
      }
    } catch (e) {
      console.warn('Failed to parse saved chat messages:', e);
    }
    return [
      {
        id: 'welcome',
        role: 'assistant',
        content: `👋 **Welcome to HireFlow Career Assistant!**\n\nI have access to your active resume and target role. I can:\n* 🎯 **Explain & boost** your ATS match score\n* ✍️ **Rewrite bullet points** using the high-impact STAR method\n* 💡 **Recommend missing skills** that hiring managers search for\n* 🎙️ **Prepare you** for tough interview questions\n\nPick a quick action below or ask me anything!`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        provider: 'gemini'
      }
    ];
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Persist messages
  useEffect(() => {
    try {
      localStorage.setItem('hireflow_copilot_messages', JSON.stringify(messages));
    } catch (e) {
      console.warn('Failed to save chat messages:', e);
    }
  }, [messages]);

  // Scroll to bottom on new message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isLoading]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const historyPayload = messages
        .filter(m => m.id !== 'welcome')
        .slice(-6)
        .map(m => ({ role: m.role, content: m.content }));

      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: historyPayload,
          context: isContextActive ? {
            targetRole: context?.targetRole,
            latestScore: context?.latestScore,
            missingKeywords: context?.missingKeywords,
            resumeText: context?.resumeText,
            jobDescription: context?.jobDescription
          } : {}
        })
      });

      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}`);
      }

      const data = await response.json();

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: formatMarkdown(data.reply || 'I analyzed your request. Here are my recommendations.'),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        provider: data.provider
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err: any) {
      console.error('Chat error:', err);
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `⚠️ **Connection Notice:** Could not connect to the backend server. Please verify the server is running on port 5000.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(formatMarkdown(text));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const confirmClearChat = () => {
    const reset = [
      {
        id: 'welcome',
        role: 'assistant' as const,
        content: `👋 **Chat reset!** How can I assist with your resume or career goals next?`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        provider: 'gemini'
      }
    ];
    setMessages(reset);
    localStorage.setItem('hireflow_copilot_messages', JSON.stringify(reset));
    setIsContextActive(false);
    localStorage.setItem('hireflow_copilot_context_active', 'false');
    setShowClearConfirm(false);
  };

  return (
    <>
      {/* Floating Toggle Button (Bottom-Right) */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4.5 py-3.5 bg-[#18181b] hover:bg-black text-white rounded-full shadow-2xl hover:shadow-black/50 hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer border border-zinc-700/60 group"
          aria-label="Open AI Career Assistant"
        >
          <div className="relative flex items-center justify-center">
            <Bot className="w-5 h-5 text-white group-hover:scale-110 transition-transform" />
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
          </div>
          <div className="flex flex-col text-left">
            <span className="text-[12px] font-extrabold tracking-tight leading-none text-white">Career AI</span>
            <span className="text-[9px] text-zinc-400 font-medium leading-tight mt-0.5">HireFlow Copilot</span>
          </div>
          <Sparkles className="w-4 h-4 text-amber-300 group-hover:rotate-12 transition-transform ml-1" />
        </button>
      )}

      {/* Floating Chat Drawer Window */}
      {isOpen && (
        <div 
          className={`fixed z-50 bg-[#141416] text-zinc-100 rounded-3xl shadow-2xl border border-zinc-800/90 flex flex-col overflow-hidden transition-all duration-300 backdrop-blur-xl ${
            isExpanded 
              ? 'bottom-4 right-4 sm:bottom-6 sm:right-6 w-[95vw] sm:w-[680px] h-[92vh]' 
              : 'bottom-4 right-4 sm:bottom-6 sm:right-6 w-[94vw] sm:w-[460px] h-[620px] max-h-[88vh]'
          }`}
        >
          
          {/* Header */}
          <div className="p-4 bg-[#18181b] text-white flex items-center justify-between border-b border-zinc-800/80 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-zinc-800 to-zinc-700 border border-zinc-700/80 flex items-center justify-center shadow-inner">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div className="text-left">
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-sm tracking-tight text-white">
                    Career Copilot
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-semibold text-[9.5px] border border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    Live AI
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 font-medium truncate max-w-[220px]">
                  {isContextActive && context?.targetRole ? `Optimizing for ${context.targetRole}` : 'Personalized Resume & Interview Coach'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 text-zinc-400">
              {/* Clear confirmation toggle */}
              <button
                onClick={() => setShowClearConfirm(prev => !prev)}
                title="Reset conversation"
                className="p-2 rounded-xl hover:bg-zinc-800/80 hover:text-rose-400 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              {/* Expand / Minimize Toggle */}
              <button
                onClick={() => setIsExpanded(prev => !prev)}
                title={isExpanded ? 'Collapse size' : 'Expand window'}
                className="hidden sm:flex p-2 rounded-xl hover:bg-zinc-800/80 hover:text-white transition-colors cursor-pointer"
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>

              {/* Close Button */}
              <button
                onClick={() => setIsOpen(false)}
                title="Minimize assistant"
                className="p-2 rounded-xl hover:bg-zinc-800/80 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* In-UI Clear Confirmation Banner (No annoying browser pop-ups!) */}
          {showClearConfirm && (
            <div className="bg-rose-950/40 border-b border-rose-900/60 p-2.5 px-4 flex items-center justify-between text-xs text-rose-200 animate-in slide-in-from-top-2 duration-150">
              <span className="flex items-center gap-1.5 font-medium">
                <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                Clear entire conversation history?
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={confirmClearChat}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] transition-colors cursor-pointer"
                >
                  Yes, Clear
                </button>
                <button
                  onClick={() => setShowClearConfirm(false)}
                  className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium text-[11px] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Active Context Banner */}
          {isContextActive && (
            <div className="bg-[#1c1c20] border-b border-zinc-800/80 px-4 py-2 text-[11px] text-zinc-300 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 truncate">
                <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] border flex items-center gap-1 shrink-0 ${tabBadge.color}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></span>
                  {tabBadge.label}
                </span>
                <span className="truncate font-medium text-zinc-300">
                  {context?.targetRole ? (
                    <>Target: <b className="text-white font-semibold">{context.targetRole}</b></>
                  ) : 'Active Profile'}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {context?.currentScreen === 'analyzer' && context?.latestScore !== undefined && (
                  <span className="font-bold px-2 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-200 text-[10.5px]">
                    Match: <span className={context.latestScore >= 70 ? 'text-emerald-400' : context.latestScore >= 50 ? 'text-amber-400' : 'text-rose-400'}>{context.latestScore}%</span>
                  </span>
                )}
                {context?.currentScreen === 'interview' && context?.latestInterviewScore !== undefined && (
                  <span className="font-bold px-2 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-200 text-[10.5px]">
                    Interview: <span className="text-emerald-400 font-extrabold">{context.latestInterviewScore}/100</span>
                  </span>
                )}
                {context?.currentScreen === 'dashboard' && context?.activeApplicationsCount !== undefined && context.activeApplicationsCount > 0 && (
                  <span className="font-bold px-2 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-blue-300 text-[10.5px]">
                    {context.activeApplicationsCount} Jobs Tracked
                  </span>
                )}
                <button
                  onClick={() => {
                    setIsContextActive(false);
                    localStorage.setItem('hireflow_copilot_context_active', 'false');
                  }}
                  title="Detach context"
                  className="p-1 rounded-md hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Messages Body */}
          <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4 bg-[#121214] text-left">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 items-start ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                {/* Avatar */}
                <div
                  className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 text-white text-[10px] font-bold shadow-md ${
                    msg.role === 'user' 
                      ? 'bg-zinc-700 border border-zinc-600 text-white' 
                      : 'bg-zinc-800 border border-zinc-700 text-amber-300'
                  }`}
                >
                  {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                {/* Message Bubble */}
                <div className="relative group max-w-[85%] sm:max-w-[88%]">
                  <div
                    className={`rounded-2xl p-4 shadow-sm transition-all ${
                      msg.role === 'user'
                        ? 'bg-zinc-800 text-white rounded-tr-sm font-medium border border-zinc-700/60 text-xs sm:text-[13px] leading-relaxed'
                        : 'bg-[#1a1a1e] border border-zinc-800/90 text-zinc-200 rounded-tl-sm shadow-md'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap">{formatMarkdown(msg.content)}</p>
                    ) : (
                      <div className="prose prose-invert prose-xs sm:prose-sm max-w-none text-zinc-200 leading-relaxed space-y-2">
                        <ReactMarkdown
                          components={{
                            h1: ({ ...props }) => <h3 className="font-extrabold text-sm sm:text-base text-white mt-3 mb-1.5 border-b border-zinc-800 pb-1" {...props} />,
                            h2: ({ ...props }) => <h4 className="font-bold text-sm text-white mt-2.5 mb-1" {...props} />,
                            h3: ({ ...props }) => <h5 className="font-bold text-xs sm:text-[13px] text-amber-300 mt-2 mb-1" {...props} />,
                            h4: ({ ...props }) => <h6 className="font-bold text-xs text-white mt-2 mb-1" {...props} />,
                            p: ({ ...props }) => <p className="text-xs sm:text-[12.5px] text-zinc-200 my-1 leading-relaxed" {...props} />,
                            ul: ({ ...props }) => <ul className="list-disc pl-4 space-y-1 my-1.5 text-xs sm:text-[12.5px] text-zinc-300" {...props} />,
                            ol: ({ ...props }) => <ol className="list-decimal pl-4 space-y-1 my-1.5 text-xs sm:text-[12.5px] text-zinc-300" {...props} />,
                            li: ({ ...props }) => <li className="my-0.5 leading-relaxed" {...props} />,
                            strong: ({ ...props }) => <strong className="font-bold text-white" {...props} />,
                            em: ({ ...props }) => <em className="italic text-zinc-300" {...props} />,
                            code: ({ ...props }) => (
                              <code className="px-1.5 py-0.5 rounded-md bg-zinc-800 font-mono text-[11px] text-amber-300 border border-zinc-700/60" {...props} />
                            ),
                            blockquote: ({ ...props }) => (
                              <blockquote className="border-l-2 border-amber-400/70 pl-3 my-2 text-zinc-300 italic bg-zinc-800/30 py-1 rounded-r-md text-xs" {...props} />
                            ),
                            hr: () => <hr className="my-2.5 border-zinc-800" />
                          }}
                        >
                          {formatMarkdown(msg.content)}
                        </ReactMarkdown>
                      </div>
                    )}
                  </div>

                  {/* Message Footer / Copy Action */}
                  <div className={`flex items-center gap-2 mt-1 px-1 ${msg.role === 'user' ? 'justify-end' : 'justify-between'}`}>
                    <span className="text-[10px] text-zinc-500">{msg.timestamp}</span>
                    {msg.role === 'assistant' && (
                      <button
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="opacity-70 group-hover:opacity-100 transition-opacity px-2 py-0.5 rounded-md bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 hover:text-white cursor-pointer flex items-center gap-1 text-[10.5px] border border-zinc-700/50"
                        title="Copy text to clipboard"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-400 font-semibold">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {/* Typing Animation */}
            {isLoading && (
              <div className="flex gap-3 items-start animate-in fade-in duration-150">
                <div className="w-7 h-7 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-amber-300 shrink-0">
                  <Bot className="w-4 h-4 animate-pulse" />
                </div>
                <div className="bg-[#1a1a1e] border border-zinc-800 rounded-2xl rounded-tl-sm p-3.5 shadow-md flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-bounce [animation-delay:0ms]"></span>
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-bounce [animation-delay:200ms]"></span>
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-bounce [animation-delay:400ms]"></span>
                  <span className="text-xs text-zinc-400 font-medium ml-1">Analyzing your request...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Smart Prompt Suggestions Chips */}
          <div className="px-3.5 py-2.5 border-t border-zinc-800/80 bg-[#161619] flex gap-2 overflow-x-auto no-scrollbar shrink-0">
            {activePrompts.map((p, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(p.prompt)}
                disabled={isLoading}
                className="shrink-0 px-3 py-1.5 rounded-full bg-zinc-800/90 hover:bg-zinc-700 text-zinc-200 hover:text-white font-medium text-[11px] border border-zinc-700/70 transition-all duration-150 cursor-pointer disabled:opacity-40 hover:scale-102 active:scale-98 shadow-xs"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Input Box Footer */}
          <div className="p-3.5 bg-[#18181b] border-t border-zinc-800/90 shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2.5"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your resume, bullet points, skills, or ATS..."
                disabled={isLoading}
                className="flex-1 px-4 py-3 rounded-2xl border border-zinc-700/80 bg-zinc-900/90 text-xs sm:text-[13px] text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-400/80 focus:border-transparent transition-all font-medium"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="w-10 h-10 rounded-2xl bg-white hover:bg-zinc-200 text-zinc-950 flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-30 disabled:hover:bg-white transition-all active:scale-95 shadow-lg"
                title="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
