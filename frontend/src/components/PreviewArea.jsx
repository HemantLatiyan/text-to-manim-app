import React, { useState } from 'react';
import { Play, Code, Download, Loader2, Maximize2, RefreshCw, Terminal, ArrowLeft } from 'lucide-react';
import clsx from 'clsx';

export default function PreviewArea({ code, videoUrl, mediaType, outputType, isRendering, onRender, activeTab, onTabChange, onEnlarge, onBack }) {

    return (
        <div className="flex flex-col h-full bg-zinc-950 border-l border-zinc-800">
            {/* Header */}
            <div className="h-14 border-b border-zinc-800 flex items-center justify-between px-4 md:px-6 bg-zinc-950">
                <div className="flex items-center gap-3">
                    <button
                        onClick={onBack}
                        className="md:hidden p-2 -ml-2 text-zinc-400 hover:text-zinc-100"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div className="flex items-center gap-2 text-zinc-100 font-semibold">
                        <span>Preview</span>
                    </div>
                </div>

            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden relative bg-zinc-900/50">
                <div className="h-full flex flex-col items-center justify-center p-8">
                    {videoUrl ? (
                        <div className="relative w-full max-w-4xl aspect-video bg-black rounded-xl overflow-hidden shadow-2xl border border-zinc-800 flex items-center justify-center group">
                            {mediaType === 'image' || videoUrl.endsWith('.png') ? (
                                <img
                                    src={videoUrl}
                                    alt="Generated Animation"
                                    className="w-full h-full object-contain cursor-zoom-in"
                                    onClick={() => onEnlarge && onEnlarge(videoUrl, 'image')}
                                />
                            ) : (
                                <video
                                    src={videoUrl}
                                    controls
                                    className="w-full h-full"
                                />
                            )}

                            {/* Maximize Button */}
                            <button
                                onClick={() => onEnlarge && onEnlarge(videoUrl, mediaType === 'image' || videoUrl.endsWith('.png') ? 'image' : 'video')}
                                className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
                                title="Maximize"
                            >
                                <Maximize2 size={20} />
                            </button>
                        </div>
                    ) : isRendering ? (
                        <div className="flex flex-col items-center justify-center gap-4 p-12">
                            <Loader2 className="animate-spin text-blue-500" size={48} />
                            <div className="text-center">
                                <h3 className="text-lg font-medium text-zinc-200">
                                    {outputType === 'image' ? 'Generating Image' : 'Rendering Animation'}
                                </h3>
                                <p className="text-sm text-zinc-500 mt-1">
                                    {outputType === 'image' ? 'This usually takes a few seconds...' : 'This usually takes a few minutes...'}
                                </p>
                            </div>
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
            </div>
        </div>
    );
}
