import React, { useState } from 'react';
import { Play, Code, Download, Loader2, Maximize2, RefreshCw, Terminal } from 'lucide-react';
import clsx from 'clsx';

export default function PreviewArea({ code, videoUrl, isRendering, onRender, activeTab, onTabChange }) {

    return (
        <div className="flex flex-col h-full bg-zinc-950 border-l border-zinc-800">
            {/* Header */}
            <div className="h-14 border-b border-zinc-800 flex items-center justify-between px-6 bg-zinc-950">
                <div className="flex gap-1 bg-zinc-900 p-1 rounded-lg border border-zinc-800">
                    <button
                        onClick={() => onTabChange('preview')}
                        className={clsx(
                            "px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200",
                            activeTab === 'preview'
                                ? "bg-zinc-800 text-white shadow-sm"
                                : "text-zinc-500 hover:text-zinc-200"
                        )}
                    >
                        Preview
                    </button>
                    <button
                        onClick={() => onTabChange('code')}
                        className={clsx(
                            "px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200",
                            activeTab === 'code'
                                ? "bg-zinc-800 text-white shadow-sm"
                                : "text-zinc-500 hover:text-zinc-200"
                        )}
                    >
                        Code
                    </button>
                </div>

                <div className="flex gap-3">
                    {code && (
                        <button
                            onClick={onRender}
                            disabled={isRendering}
                            className="flex items-center gap-2 px-4 py-1.5 bg-white text-zinc-950 rounded-md hover:bg-zinc-200 disabled:opacity-50 text-xs font-semibold transition-all"
                        >
                            {isRendering ? <Loader2 className="animate-spin" size={14} /> : <Play size={14} fill="currentColor" />}
                            {isRendering ? 'Rendering...' : 'Render'}
                        </button>
                    )}
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden relative bg-zinc-900/50">
                {activeTab === 'preview' && (
                    <div className="h-full flex flex-col items-center justify-center p-8">
                        {videoUrl ? (
                            <div className="relative w-full max-w-4xl aspect-video bg-black rounded-xl overflow-hidden shadow-2xl border border-zinc-800">
                                <video
                                    src={videoUrl}
                                    controls
                                    className="w-full h-full"
                                />
                            </div>
                        ) : (
                            <div className="text-zinc-500 flex flex-col items-center gap-4 p-12 rounded-2xl border border-zinc-800/50 bg-zinc-900/50">
                                <div className="w-16 h-16 rounded-full bg-zinc-800/50 flex items-center justify-center">
                                    <Play size={24} className="opacity-20 ml-1" />
                                </div>
                                <div className="text-center">
                                    <h3 className="text-sm font-medium text-zinc-300">No animation generated</h3>
                                    <p className="text-xs text-zinc-500 mt-1">Your video will appear here</p>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'code' && (
                    <div className="h-full overflow-auto p-0">
                        <div className="min-h-full bg-[#0d0d0d]">
                            <div className="flex items-center justify-between px-4 py-2 bg-[#18181b] border-b border-zinc-800 sticky top-0">
                                <div className="flex items-center gap-2 text-zinc-400">
                                    <Terminal size={14} />
                                    <span className="text-xs font-mono">scene.py</span>
                                </div>
                            </div>
                            <pre className="p-6 overflow-auto text-sm font-mono leading-relaxed text-zinc-300">
                                <code>{code || "# No code generated yet"}</code>
                            </pre>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
