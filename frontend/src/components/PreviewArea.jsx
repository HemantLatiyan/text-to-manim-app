import React, { useState, useRef, useEffect } from 'react';
import { Play, Code, Download, Loader2, Maximize2, RefreshCw, Terminal, ArrowLeft, ZoomIn, ZoomOut, Move } from 'lucide-react';
import clsx from 'clsx';

export default function PreviewArea({ videoUrl, mediaType, outputType, isRendering, onEnlarge, onBack, isSocialMedia }) {
    const [scale, setScale] = useState(1);
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const containerRef = useRef(null);

    // Reset zoom/pan when video changes
    useEffect(() => {
        setScale(1);
        setPosition({ x: 0, y: 0 });
    }, [videoUrl]);

    const handleWheel = (e) => {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            const delta = e.deltaY * -0.01;
            const newScale = Math.min(Math.max(0.5, scale + delta), 4);
            setScale(newScale);
        }
    };

    const handleMouseDown = (e) => {
        // Only allow dragging if zoomed in or if explicitly in pan mode (optional, here we just allow drag always if scaled > 1 or just always for convenience)
        if (scale > 1) {
            setIsDragging(true);
            setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
        }
    };

    const handleMouseMove = (e) => {
        if (isDragging) {
            setPosition({
                x: e.clientX - dragStart.x,
                y: e.clientY - dragStart.y
            });
        }
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    const handleZoomIn = () => setScale(prev => Math.min(prev + 0.5, 4));
    const handleZoomOut = () => setScale(prev => Math.max(prev - 0.5, 0.5));
    const handleResetZoom = () => {
        setScale(1);
        setPosition({ x: 0, y: 0 });
    };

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

                {/* Zoom Controls */}
                {videoUrl && (
                    <div className="flex items-center gap-1 bg-zinc-900 rounded-lg p-1 border border-zinc-800">
                        <button onClick={handleZoomOut} className="p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded" title="Zoom Out">
                            <ZoomOut size={14} />
                        </button>
                        <span className="text-xs text-zinc-500 w-8 text-center">{Math.round(scale * 100)}%</span>
                        <button onClick={handleZoomIn} className="p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded" title="Zoom In">
                            <ZoomIn size={14} />
                        </button>
                        <button onClick={handleResetZoom} className="p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded ml-1" title="Reset">
                            <RefreshCw size={14} />
                        </button>
                    </div>
                )}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden relative bg-zinc-900/50">
                <div
                    className="h-full w-full flex items-center justify-center p-4 md:p-8 overflow-hidden"
                    onWheel={handleWheel}
                >
                    {videoUrl ? (
                        <div
                            ref={containerRef}
                            className={clsx(
                                "relative bg-black rounded-xl shadow-2xl border border-zinc-800 flex items-center justify-center group transition-transform duration-100 ease-out",
                                isSocialMedia
                                    ? "h-full max-h-[85vh] w-auto aspect-[9/16]"
                                    : "w-full max-w-4xl aspect-video",
                                isDragging ? "cursor-grabbing" : scale > 1 ? "cursor-grab" : "cursor-default"
                            )}
                            style={{
                                aspectRatio: isSocialMedia ? '9/16' : '16/9',
                                transform: `scale(${scale}) translate(${position.x / scale}px, ${position.y / scale}px)`
                            }}
                            onMouseDown={handleMouseDown}
                            onMouseMove={handleMouseMove}
                            onMouseUp={handleMouseUp}
                            onMouseLeave={handleMouseUp}
                        >
                            {mediaType === 'image' || videoUrl.endsWith('.png') ? (
                                <img
                                    src={videoUrl}
                                    alt="Generated Animation"
                                    className="w-full h-full object-contain pointer-events-none select-none"
                                />
                            ) : (
                                <video
                                    src={videoUrl}
                                    controls={!isDragging} // Disable controls while dragging to prevent conflict
                                    className="w-full h-full pointer-events-auto"
                                />
                            )}

                            {/* Action Buttons - Only show if not zoomed/dragged */}
                            {scale === 1 && (
                                <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                    {/* Download Button */}
                                    <button
                                        onClick={async (e) => {
                                            e.stopPropagation();
                                            e.preventDefault();
                                            try {
                                                const response = await fetch(videoUrl);
                                                const blob = await response.blob();
                                                const blobUrl = window.URL.createObjectURL(blob);
                                                const link = document.createElement('a');
                                                link.href = blobUrl;
                                                link.download = mediaType === 'image' || videoUrl.endsWith('.png') ? 'animation.png' : 'animation.mp4';
                                                document.body.appendChild(link);
                                                link.click();
                                                document.body.removeChild(link);
                                                window.URL.revokeObjectURL(blobUrl);
                                            } catch (err) {
                                                console.error('Download failed:', err);
                                                // Fallback: open in new tab
                                                window.open(videoUrl, '_blank');
                                            }
                                        }}
                                        className="p-2 bg-black/50 text-white rounded-lg hover:bg-black/70"
                                        title="Download"
                                    >
                                        <Download size={20} />
                                    </button>
                                    {/* Maximize Button */}
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onEnlarge && onEnlarge(videoUrl, mediaType === 'image' || videoUrl.endsWith('.png') ? 'image' : 'video');
                                        }}
                                        className="p-2 bg-black/50 text-white rounded-lg hover:bg-black/70"
                                        title="Maximize"
                                    >
                                        <Maximize2 size={20} />
                                    </button>
                                </div>
                            )}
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
