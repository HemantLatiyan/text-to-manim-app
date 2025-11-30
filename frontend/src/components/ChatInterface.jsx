import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Sparkles, Bot, User, Settings2, Play, Code, Plus, History, Trash2, X, MessageSquare, Key, KeyRoundIcon } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import clsx from 'clsx';
import geminiIcon from '../assets/gemini-color.svg';
import openaiIcon from '../assets/icons8-chatgpt-50.png';
import anthropicIcon from '../assets/icons8-claude-48.png';
import deepseekIcon from '../assets/icons8-deepseek-48.png';

export default function ChatInterface({
    messages,
    onSendMessage,
    isLoading,
    quality,
    setQuality,
    model,
    setModel,
    onViewResult,
    onNewChat,
    apiKeys,
    setApiKeys,
    sessions,
    currentSessionId,
    onLoadSession,
    onDeleteSession
}) {
    const [input, setInput] = useState('');
    const [showHistory, setShowHistory] = useState(false);
    const [selectedProvider, setSelectedProvider] = useState('google');
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);



    const handleSubmit = (e) => {
        e.preventDefault();
        if (!apiKeys[selectedProvider]) {
            // TODO: Prompt to add key for this provider
            alert(`Please add an API key for ${selectedProvider} in Settings.`);
            return;
        }
        if (input.trim() && !isLoading) {
            onSendMessage(input);
            setInput('');
        }
    };

    const SUGGESTIONS = [
        { title: "Pythagorean Theorem", prompt: "Visually prove the Pythagorean theorem a^2 + b^2 = c^2 using geometry." },
        { title: "Sorting Algorithm", prompt: "Visualize how Bubble Sort works on a list of random numbers." },
        { title: "Neural Network", prompt: "Create a visualization of a simple neural network with input, hidden, and output layers." },
        { title: "Physics Simulation", prompt: "Simulate a projectile motion with velocity vectors and trajectory path." }
    ];

    const MODELS = {
        google: [
            { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash' },
            { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro' },
            { id: 'gemini-3-pro-preview', name: 'Gemini 3 Pro Preview' }
        ],
        openai: [
            { id: 'gpt-4o', name: 'GPT-4o' },
            { id: 'gpt-4-turbo', name: 'GPT-4 Turbo' },
            { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' }
        ],
        anthropic: [
            { id: 'claude-3-5-sonnet-20240620', name: 'Claude 3.5 Sonnet' },
            { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus' },
            { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku' }
        ],
        deepseek: [
            { id: 'deepseek-chat', name: 'DeepSeek Chat' },
            { id: 'deepseek-coder', name: 'DeepSeek Coder' }
        ]
    };

    const PROVIDER_ICONS = {
        google: geminiIcon,
        openai: openaiIcon,
        anthropic: anthropicIcon,
        deepseek: deepseekIcon
    };

    const currentModels = MODELS[selectedProvider] || [];

    // Reset model when provider changes
    useEffect(() => {
        if (currentModels.length > 0) {
            setModel(currentModels[0].id);
        }
    }, [selectedProvider]);

    return (
        <div className="flex flex-col h-full bg-zinc-950 relative overflow-hidden font-sans">


            {/* History Sidebar */}
            <div className={clsx(
                "absolute inset-y-0 left-0 z-40 w-72 bg-zinc-900/95 backdrop-blur-xl border-r border-zinc-800 transform transition-transform duration-300 ease-spring flex flex-col shadow-2xl",
                showHistory ? "translate-x-0" : "-translate-x-full"
            )}>
                <div className="p-4 border-b border-zinc-800/50 flex items-center justify-between">
                    <h3 className="font-semibold text-zinc-100 flex items-center gap-2">
                        <History size={18} className="text-blue-500" />
                        History
                    </h3>
                    <button
                        onClick={() => setShowHistory(false)}
                        className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-200 transition-colors"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-2">
                    {sessions.length === 0 ? (
                        <div className="text-center py-12 px-4 text-zinc-500 text-sm">
                            <MessageSquare size={24} className="mx-auto mb-3 opacity-30" />
                            <p>No chat history yet.</p>
                            <p className="text-xs mt-1 opacity-70">Start a conversation to save it automatically.</p>
                        </div>
                    ) : (
                        sessions.map(session => (
                            <div
                                key={session.id}
                                onClick={() => {
                                    onLoadSession(session);
                                    if (window.innerWidth < 768) setShowHistory(false);
                                }}
                                className={clsx(
                                    "group flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all border",
                                    currentSessionId === session.id
                                        ? "bg-blue-500/10 border-blue-500/30 shadow-sm"
                                        : "bg-transparent border-transparent hover:bg-zinc-800/50 hover:border-zinc-700/50"
                                )}
                            >
                                <div className="flex-1 min-w-0 mr-3">
                                    <h4 className={clsx(
                                        "text-sm font-medium truncate mb-0.5",
                                        currentSessionId === session.id ? "text-blue-400" : "text-zinc-300 group-hover:text-zinc-100"
                                    )}>
                                        {session.title || "New Conversation"}
                                    </h4>
                                    <p className="text-[10px] text-zinc-500 truncate font-medium">
                                        {new Date(session.date).toLocaleDateString()} • {new Date(session.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                </div>
                                <button
                                    onClick={(e) => onDeleteSession(e, session.id)}
                                    className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                                    title="Delete chat"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Overlay for mobile/when history is open */}
            {showHistory && (
                <div
                    className="absolute inset-0 z-30 bg-black/60 backdrop-blur-sm transition-opacity duration-300"
                    onClick={() => setShowHistory(false)}
                />
            )}

            {/* Header */}
            <div className="h-16 border-b border-zinc-800/50 flex items-center justify-between px-6 bg-zinc-950/80 backdrop-blur-xl absolute top-0 left-0 right-0 z-20">
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2.5 text-zinc-100 font-semibold ml-1">
                        <span className="tracking-tight">Text to Manim</span>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={onNewChat}
                        className="flex items-center gap-2 px-3 py-2 hover:bg-zinc-900 rounded-xl text-zinc-400 hover:text-zinc-100 transition-colors"
                        title="New Animation"
                    >
                        <Plus size={18} />
                        <span className="text-sm font-medium">New</span>
                    </button>
                    <div className="w-px h-6 bg-zinc-800 mx-1" />
                    <button
                        onClick={() => setShowHistory(!showHistory)}
                        className={clsx(
                            "p-2.5 rounded-xl transition-all duration-200",
                            showHistory ? "bg-blue-500/10 text-blue-400" : "hover:bg-zinc-900 text-zinc-400 hover:text-zinc-100"
                        )}
                        title="History"
                    >
                        <History size={20} />
                    </button>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto pt-20 pb-60 px-4 space-y-8 relative z-10 scroll-smooth">
                {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-8 animate-in fade-in duration-500 slide-in-from-bottom-4">
                        {/* <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-6 shadow-xl">
                            <Sparkles size={32} className="text-blue-500" />
                        </div> */}
                        <h2 className="text-3xl font-bold text-zinc-100 mb-3 tracking-tight">What would you like to animate?</h2>
                        <p className="text-zinc-500 mb-10 max-w-md text-base leading-relaxed">
                            Describe a mathematical concept, physics simulation, or algorithm, and I'll generate the Manim code for you.
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-2xl">
                            {SUGGESTIONS.map((suggestion, index) => (
                                <button
                                    key={index}
                                    onClick={() => {
                                        if (!apiKeys[selectedProvider]) {
                                            alert(`Please add an API key for ${selectedProvider} in Settings.`);
                                        } else {
                                            onSendMessage(suggestion.prompt);
                                        }
                                    }}
                                    className="text-left p-5 rounded-2xl border border-zinc-800 bg-zinc-900/30 hover:bg-zinc-900 hover:border-zinc-700 transition-all group hover:shadow-lg hover:shadow-black/20 hover:-translate-y-0.5"
                                >
                                    <h3 className="text-sm font-semibold text-zinc-200 group-hover:text-blue-400 mb-1.5 transition-colors">
                                        {suggestion.title}
                                    </h3>
                                    <p className="text-xs text-zinc-500 line-clamp-2 leading-relaxed">
                                        {suggestion.prompt}
                                    </p>
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    messages.map((msg, idx) => (
                        <div key={idx} className={clsx(
                            "flex gap-4 max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-300 fill-mode-backwards",
                            msg.role === 'user' ? "justify-end" : "justify-start"
                        )} style={{ animationDelay: `${idx * 50}ms` }}>
                            <div className={clsx(
                                "rounded-2xl px-6 py-4 max-w-[85%] text-sm leading-relaxed shadow-md",
                                msg.role === 'user'
                                    ? "bg-white text-zinc-900"
                                    : "bg-zinc-900/80 border border-zinc-800 text-zinc-300"
                            )}>
                                <ReactMarkdown
                                    components={{
                                        code({ node, inline, className, children, ...props }) {
                                            return !inline ? (
                                                <div className="bg-zinc-950 rounded-xl p-4 my-3 border border-zinc-800/50 overflow-x-auto font-mono text-xs shadow-inner">
                                                    {children}
                                                </div>
                                            ) : (
                                                <code className={clsx(
                                                    "px-1.5 py-0.5 rounded font-mono text-xs",
                                                    msg.role === 'user' ? "bg-zinc-100 text-zinc-700" : "bg-zinc-950 text-zinc-300"
                                                )} {...props}>
                                                    {children}
                                                </code>
                                            )
                                        }
                                    }}
                                >
                                    {msg.content}
                                </ReactMarkdown>

                                {msg.role === 'assistant' && msg.code && (
                                    <div className="mt-4 pt-3 border-t border-zinc-800/50 flex gap-2">
                                        <button
                                            onClick={() => onViewResult(msg.code, msg.videoUrl, 'code')}
                                            className="flex items-center gap-2 px-3 py-1.5 bg-zinc-950 hover:bg-zinc-800 rounded-lg text-xs font-medium transition-colors text-zinc-400 hover:text-zinc-200 border border-zinc-800/50"
                                        >
                                            <Code size={14} />
                                            View Code
                                        </button>
                                        {msg.videoUrl && (
                                            <button
                                                onClick={() => onViewResult(msg.code, msg.videoUrl, 'preview')}
                                                className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg text-xs font-medium transition-colors border border-blue-500/20"
                                            >
                                                <Play size={14} />
                                                Watch Video
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))
                )}
                {isLoading && (
                    <div className="flex gap-4 max-w-4xl mx-auto animate-in fade-in duration-300">
                        <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl px-6 py-4 shadow-sm flex items-center gap-3">
                            <Loader2 className="animate-spin text-blue-500" size={18} />
                            <span className="text-sm text-zinc-400 font-medium">Generating animation code...</span>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>


            {/* Input Area */}
            <div className="p-6 bg-zinc-950/80 backdrop-blur-xl border-t border-zinc-800/50 absolute bottom-0 left-0 right-0 z-20">
                <form onSubmit={handleSubmit} className="relative max-w-4xl mx-auto">
                    <div className="relative group rounded-3xl bg-zinc-900/50 border border-zinc-800 focus-within:border-zinc-700 focus-within:ring-1 focus-within:ring-zinc-700/50 transition-all shadow-lg shadow-black/20 flex flex-col p-4">

                        {/* Text Area */}
                        <textarea
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSubmit(e);
                                }
                            }}
                            placeholder="How can I help you today?"
                            className="w-full bg-transparent text-zinc-100 text-base px-2 py-2 focus:outline-none placeholder-zinc-500 resize-none min-h-[60px] max-h-[200px] scrollbar-thin scrollbar-thumb-zinc-700 scrollbar-track-transparent"
                            disabled={isLoading}
                            rows={1}
                            style={{ height: 'auto', minHeight: '60px' }}
                        />

                        {/* Bottom Toolbar */}
                        <div className="flex items-center justify-between mt-2 pt-2">
                            {/* Left side (can be used for attachments later, currently empty or for spacing) */}
                            <div className="flex items-center gap-2">
                                {/* Placeholder for future attachment button if needed */}
                            </div>

                            {/* Right side: Controls + Send */}
                            <div className="flex items-center gap-3">
                                {/* Quality Selector */}
                                <div className="relative group">
                                    <select
                                        value={quality}
                                        onChange={(e) => setQuality(e.target.value)}
                                        className="appearance-none bg-zinc-800/50 hover:bg-zinc-800 text-zinc-400 text-xs font-medium rounded-xl pl-3 pr-8 py-2 border border-zinc-700/50 focus:outline-none focus:border-zinc-600 cursor-pointer transition-all"
                                    >
                                        <option value="low">480p</option>
                                        <option value="medium">720p</option>
                                        <option value="high">1080p</option>
                                    </select>
                                    <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500">
                                        <svg width="8" height="5" viewBox="0 0 8 5" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M1 1L4 4L7 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                    </div>
                                </div>

                                {/* Provider Selector */}
                                <div className="relative group">
                                    <div className="absolute left-2.5 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                                        <img
                                            src={PROVIDER_ICONS[selectedProvider]}
                                            alt={selectedProvider}
                                            className={clsx(
                                                "w-4 h-4 object-contain opacity-80",
                                                selectedProvider === 'openai' && "invert"
                                            )}
                                        />
                                    </div>
                                    <select
                                        value={selectedProvider}
                                        onChange={(e) => setSelectedProvider(e.target.value)}
                                        className="appearance-none bg-zinc-800/50 hover:bg-zinc-800 text-zinc-400 text-xs font-medium rounded-xl pl-9 pr-8 py-2 border border-zinc-700/50 focus:outline-none focus:border-zinc-600 cursor-pointer transition-all"
                                    >
                                        <option value="google">Google Gemini</option>
                                        <option value="openai">OpenAI</option>
                                        <option value="anthropic">Anthropic</option>
                                        <option value="deepseek">DeepSeek</option>
                                    </select>
                                    <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500">
                                        <svg width="8" height="5" viewBox="0 0 8 5" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M1 1L4 4L7 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                    </div>
                                </div>

                                {/* Model Selector */}
                                <div className="relative group">
                                    <select
                                        value={model}
                                        onChange={(e) => setModel(e.target.value)}
                                        className="appearance-none bg-zinc-800/50 hover:bg-zinc-800 text-zinc-300 text-xs font-medium rounded-xl pl-3 pr-8 py-2 border border-zinc-700/50 focus:outline-none focus:border-zinc-600 cursor-pointer transition-all"
                                    >
                                        {currentModels.map(m => (
                                            <option key={m.id} value={m.id}>{m.name}</option>
                                        ))}
                                    </select>
                                    <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500">
                                        <svg width="8" height="5" viewBox="0 0 8 5" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M1 1L4 4L7 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                    </div>
                                </div>

                                {/* Send Button */}
                                <button
                                    type="submit"
                                    disabled={!input.trim() || isLoading}
                                    className="p-2 bg-white hover:bg-zinc-200 text-zinc-950 rounded-xl disabled:opacity-50 disabled:hover:bg-white transition-all shadow-md hover:shadow-lg hover:scale-105 active:scale-95"
                                >
                                    {isLoading ? (
                                        <Loader2 size={16} className="animate-spin" />
                                    ) : (
                                        <Send size={16} />
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </form>
                {/* <div className="text-center mt-3">
                    <p className="text-[10px] text-zinc-600 font-medium">
                        AI generated content may be inaccurate.
                    </p>
                </div> */}
            </div>
        </div >
    );
}
