import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Eye, EyeOff, Check, ExternalLink } from 'lucide-react';
import geminiIcon from '../assets/gemini-color.svg';
import openaiIcon from '../assets/icons8-chatgpt-50.png';
import anthropicIcon from '../assets/icons8-claude-48.png';
import deepseekIcon from '../assets/icons8-deepseek-48.png';

export default function ApiKeysModal({ onClose, apiKeys, setApiKeys }) {
    const [newKey, setNewKey] = useState('');
    const [selectedProvider, setSelectedProvider] = useState('google');
    const [showKey, setShowKey] = useState(false);

    const PROVIDERS = [
        { id: 'google', name: 'Google Gemini', icon: geminiIcon, url: 'https://aistudio.google.com/app/apikey' },
        { id: 'openai', name: 'OpenAI', icon: openaiIcon, url: 'https://platform.openai.com/api-keys' },
        { id: 'anthropic', name: 'Anthropic', icon: anthropicIcon, url: 'https://console.anthropic.com/settings/keys' },
        { id: 'deepseek', name: 'DeepSeek', icon: deepseekIcon, url: 'https://platform.deepseek.com/api_keys' }
    ];

    const handleAddKey = (e) => {
        e.preventDefault();
        if (!newKey.trim()) return;

        setApiKeys(prev => ({
            ...prev,
            [selectedProvider]: newKey.trim()
        }));
        setNewKey('');
    };

    const handleDeleteKey = (provider) => {
        setApiKeys(prev => {
            const newKeys = { ...prev };
            delete newKeys[provider];
            return newKeys;
        });
    };

    return (
        <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={onClose}>
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold text-zinc-100">Manage API Keys</h3>
                    <button onClick={onClose} className="p-1 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-200 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="space-y-6">
                    {/* Add New Key */}
                    <form onSubmit={handleAddKey} className="space-y-3">
                        <label className="block text-sm font-medium text-zinc-400">Add New Key</label>
                        <div className="flex gap-2">
                            <select
                                value={selectedProvider}
                                onChange={(e) => setSelectedProvider(e.target.value)}
                                className="bg-zinc-950 border border-zinc-800 text-zinc-300 text-sm rounded-xl px-3 py-2 focus:outline-none focus:border-zinc-700"
                            >
                                {PROVIDERS.map(p => (
                                    <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                            </select>
                            <div className="relative flex-1">
                                <input
                                    type={showKey ? "text" : "password"}
                                    value={newKey}
                                    onChange={(e) => setNewKey(e.target.value)}
                                    placeholder="sk-..."
                                    className="w-full bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm rounded-xl pl-3 pr-10 py-2 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowKey(!showKey)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                                >
                                    {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                                </button>
                            </div>
                            <button
                                type="submit"
                                disabled={!newKey.trim()}
                                className="p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl disabled:opacity-50 disabled:hover:bg-blue-600 transition-colors"
                            >
                                <Plus size={20} />
                            </button>
                        </div>
                    </form>

                    {/* List Keys */}
                    <div className="space-y-3">
                        <label className="block text-sm font-medium text-zinc-400">Your Keys</label>
                        <div className="space-y-2">
                            {PROVIDERS.map(provider => {
                                const hasKey = !!apiKeys[provider.id];
                                return (
                                    <div key={provider.id} className="flex items-center justify-between p-3 bg-zinc-800/30 border border-zinc-800 rounded-xl">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-2 h-2 rounded-full ${hasKey ? 'bg-green-500' : 'bg-zinc-700'}`} />
                                            <img
                                                src={provider.icon}
                                                alt={provider.name}
                                                className={`w-5 h-5 object-contain opacity-80 ${provider.id === 'openai' ? 'invert' : ''}`}
                                            />
                                            <span className="text-sm font-medium text-zinc-300">{provider.name}</span>
                                        </div>
                                        {hasKey ? (
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs text-zinc-500 font-mono">
                                                    {apiKeys[provider.id].slice(0, 4)}...{apiKeys[provider.id].slice(-4)}
                                                </span>
                                                <button
                                                    onClick={() => handleDeleteKey(provider.id)}
                                                    className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        ) : (
                                            <a
                                                href={provider.url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 hover:underline"
                                            >
                                                Get Key <ExternalLink size={10} />
                                            </a>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
