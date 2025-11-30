import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Library, Settings, Video, Box, KeyRound, LogOut, FolderInput, FolderCheck, FolderSync } from 'lucide-react';
import clsx from 'clsx';

import ttmLogo from '../assets/ttm_logo.svg';

export default function Sidebar({ activeTab, setActiveTab, onOpenApiKeys, onConnectFolder, folderPermission }) {
    const [showMenu, setShowMenu] = useState(false);
    const menuRef = useRef(null);

    const tabs = [
        { id: 'chat', icon: MessageSquare, label: 'Chat' },
        { id: 'library', icon: Library, label: 'Library' },
    ];

    useEffect(() => {
        function handleClickOutside(event) {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setShowMenu(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [menuRef]);

    return (
        <div className="w-16 h-screen bg-zinc-950 border-r border-zinc-800 flex flex-col items-center py-6 z-50">
            <div className="mb-8">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-lg shadow-white/5 overflow-hidden">
                    <img src={ttmLogo} alt="TTM Logo" className="w-full h-full object-contain" />
                </div>
            </div>

            <div className="flex flex-col gap-3 w-full px-2">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={clsx(
                            "p-3 rounded-lg transition-all duration-200 flex justify-center group relative",
                            activeTab === tab.id
                                ? "bg-zinc-800 text-white"
                                : "text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200"
                        )}
                        title={tab.label}
                    >
                        <tab.icon size={20} strokeWidth={2} />
                        {activeTab === tab.id && (
                            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-white rounded-r-full" />
                        )}
                    </button>
                ))}
            </div>

            <div className="mt-auto px-2 relative" ref={menuRef}>
                {showMenu && (
                    <div className="absolute bottom-full left-2 mb-2 w-48 bg-zinc-900 border border-zinc-800 rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-left-2 duration-200">
                        <div className="p-1">
                            <button
                                onClick={() => {
                                    onOpenApiKeys();
                                    setShowMenu(false);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-lg transition-colors"
                            >
                                <KeyRound size={16} />
                                Manage API Keys
                            </button>
                            <button
                                onClick={() => {
                                    onConnectFolder();
                                    setShowMenu(false);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-lg transition-colors"
                            >
                                {folderPermission === 'granted' ? (
                                    <FolderCheck size={16} className="text-green-500" />
                                ) : folderPermission === 'prompt' ? (
                                    <FolderSync size={16} className="text-amber-500" />
                                ) : (
                                    <FolderInput size={16} />
                                )}

                                {folderPermission === 'granted'
                                    ? 'Folder Connected'
                                    : folderPermission === 'prompt'
                                        ? 'Reconnect Folder'
                                        : 'Connect Folder'}
                            </button>
                            {/* Placeholder for future settings */}
                            {/* <button
                                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-lg transition-colors"
                            >
                                <Settings size={16} />
                                Preferences
                            </button>
                            <div className="h-px bg-zinc-800 my-1" />
                            <button
                                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
                            >
                                <LogOut size={16} />
                                Sign Out
                            </button> */}
                        </div>
                    </div>
                )}
                <button
                    onClick={() => setShowMenu(!showMenu)}
                    className={clsx(
                        "p-3 rounded-lg transition-colors",
                        showMenu ? "bg-zinc-800 text-white" : "text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200"
                    )}
                >
                    <Settings size={20} strokeWidth={2} />
                </button>
            </div>
        </div>
    );
}
