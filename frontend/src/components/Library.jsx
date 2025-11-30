import React, { useEffect, useState } from 'react';
import { Play, Clock, Film, Grid, Search } from 'lucide-react';

export default function Library({ onSelectVideo, directoryHandle }) {
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    const filteredVideos = videos.filter(video =>
        video.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    useEffect(() => {
        let isMounted = true;
        const objectUrls = [];

        const loadVideos = async () => {
            setLoading(true);
            try {
                if (directoryHandle) {
                    const localVideos = [];
                    for await (const entry of directoryHandle.values()) {
                        if (entry.kind === 'file' && entry.name.endsWith('.mp4')) {
                            const file = await entry.getFile();
                            const videoUrl = URL.createObjectURL(file);
                            objectUrls.push(videoUrl);

                            let thumbnailUrl = null;
                            try {
                                const thumbName = entry.name.replace('.mp4', '.png');
                                const thumbHandle = await directoryHandle.getFileHandle(thumbName);
                                const thumbFile = await thumbHandle.getFile();
                                thumbnailUrl = URL.createObjectURL(thumbFile);
                                objectUrls.push(thumbnailUrl);
                            } catch (e) {
                                // No thumbnail found, ignore
                            }

                            localVideos.push({
                                name: entry.name,
                                url: videoUrl,
                                thumbnail: thumbnailUrl,
                                isLocal: true
                            });
                        }
                    }
                    if (isMounted) setVideos(localVideos);
                } else {
                    const res = await fetch(`${import.meta.env.VITE_API_URL}/api/library`);
                    const data = await res.json();
                    if (isMounted) setVideos(data.videos);
                }
            } catch (err) {
                console.error("Failed to load library", err);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        loadVideos();

        return () => {
            isMounted = false;
            // Cleanup object URLs
            objectUrls.forEach(url => URL.revokeObjectURL(url));
        };
    }, [directoryHandle]);

    if (loading) {
        return (
            <div className="h-full flex items-center justify-center text-zinc-500">
                <div className="animate-pulse flex flex-col items-center gap-3">
                    <div className="w-10 h-10 bg-zinc-800 rounded-full"></div>
                    <div className="h-3 w-24 bg-zinc-800 rounded"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="p-8 h-full overflow-auto bg-zinc-950">
            <div className="max-w-7xl mx-auto">
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-zinc-900 rounded-lg border border-zinc-800">
                            <Grid className="text-zinc-100" size={20} />
                        </div>
                        <div>
                            <h2 className="text-xl font-semibold text-zinc-100">Library</h2>
                            <p className="text-zinc-500 text-xs">Your generated animations</p>
                        </div>
                    </div>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
                        <input
                            type="text"
                            placeholder="Search animations..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="bg-zinc-900 border border-zinc-800 text-zinc-100 text-sm rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:border-zinc-700 w-64 transition-all"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {(filteredVideos || []).map((video, idx) => (
                        <div
                            key={idx}
                            onClick={() => onSelectVideo(video.url)}
                            className="group relative aspect-video bg-zinc-900 rounded-xl overflow-hidden cursor-pointer border border-zinc-800 hover:border-zinc-700 transition-all duration-300"
                        >
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10">
                                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-zinc-950 shadow-lg transform scale-90 group-hover:scale-100 transition-transform duration-200">
                                    <Play size={20} fill="currentColor" className="ml-1" />
                                </div>
                            </div>

                            <img
                                src={video.isLocal ? (video.thumbnail || "https://placehold.co/600x400/18181b/a1a1aa?text=No+Thumbnail") : `${import.meta.env.VITE_API_URL}${video.thumbnail}`}
                                alt={video.name}
                                className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-300"
                                onError={(e) => {
                                    e.target.onerror = null;
                                    // Fallback to video if thumbnail fails (or placeholder)
                                    e.target.src = "https://placehold.co/600x400/18181b/a1a1aa?text=No+Thumbnail";
                                }}
                            />

                            <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 to-transparent">
                                <p className="text-sm font-medium text-zinc-200 truncate">{video.name}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
