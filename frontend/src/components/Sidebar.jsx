import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Library, Settings, Video, Box, KeyRound, LogOut, FolderInput, FolderCheck, FolderSync, FolderX, X } from 'lucide-react';
import clsx from 'clsx';

import ttmLogo from '../assets/ttm_logo.svg';

export default function Sidebar({ activeTab, setActiveTab, onOpenApiKeys, onConnectFolder, folderPermission, isOpen, onClose, isSafari = false }) {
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
        <>
            {/* Mobile Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
                    onClick={onClose}
                />
            )}

            {/* Sidebar Container */}
            <div className={clsx(
                "fixed inset-y-0 left-0 z-50 w-64 bg-zinc-950 border-r border-zinc-800 transform transition-transform duration-300 ease-spring flex flex-col py-6 md:relative md:w-16 md:transform-none md:flex",
                isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
            )}>
                <div className="mb-8 px-4 md:px-0 flex items-center justify-between md:justify-center">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-lg shadow-white/5 overflow-hidden">
                        <img src={ttmLogo} alt="TTM Logo" className="w-full h-full object-contain" />
                    </div>
                    <button
                        onClick={onClose}
                        className="md:hidden p-2 text-zinc-500 hover:text-zinc-100"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="flex flex-col gap-2 w-full px-3 md:px-2">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={clsx(
                                "p-3 rounded-lg transition-all duration-200 flex items-center gap-3 md:justify-center group relative",
                                activeTab === tab.id
                                    ? "bg-zinc-800 text-white"
                                    : "text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200"
                            )}
                            title={tab.label}
                        >
                            <tab.icon size={20} strokeWidth={2} />
                            <span className="md:hidden font-medium text-sm">{tab.label}</span>
                            {activeTab === tab.id && (
                                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-white rounded-r-full" />
                            )}
                        </button>
                    ))}
                </div>

                <div className="mt-auto px-3 md:px-2 relative" ref={menuRef}>
                    {showMenu && (
                        <div className="absolute bottom-full left-0 mb-2 w-48 bg-zinc-900 border border-zinc-800 rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-200 z-50">
                            <div className="p-1">
                                <button
                                    onClick={() => {
                                        onOpenApiKeys();
                                        setShowMenu(false);
                                        if (window.innerWidth < 768) onClose();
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
                                        if (window.innerWidth < 768) onClose();
                                    }}
                                    className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg transition-colors ${isSafari
                                            ? 'text-zinc-500 hover:text-zinc-400 hover:bg-zinc-800/50'
                                            : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
                                        }`}
                                >
                                    {isSafari ? (
                                        <FolderX size={16} className="text-zinc-500" />
                                    ) : folderPermission === 'granted' ? (
                                        <FolderCheck size={16} className="text-green-500" />
                                    ) : folderPermission === 'prompt' ? (
                                        <FolderSync size={16} className="text-amber-500" />
                                    ) : (
                                        <FolderInput size={16} />
                                    )}

                                    {isSafari
                                        ? 'Not Supported (Safari)'
                                        : folderPermission === 'granted'
                                            ? 'Folder Connected'
                                            : folderPermission === 'prompt'
                                                ? 'Reconnect Folder'
                                                : 'Connect Folder'}
                                </button>
                            </div>
                        </div>
                    )}
                    <button
                        onClick={() => setShowMenu(!showMenu)}
                        className={clsx(
                            "w-full p-3 rounded-lg transition-colors flex items-center gap-3 md:justify-center",
                            showMenu ? "bg-zinc-800 text-white" : "text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200"
                        )}
                    >
                        <Settings size={20} strokeWidth={2} />
                        <span className="md:hidden font-medium text-sm">Settings</span>
                    </button>
                </div>
            </div>
        </>
    );
}
