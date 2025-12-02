import React, { useEffect, useState } from 'react';
import { Play, Clock, Film, Grid, Search, Image as ImageIcon, Menu } from 'lucide-react';

export default function Library({ onSelectVideo, directoryHandle, onToggleSidebar }) {
    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    const [activeTab, setActiveTab] = useState('video'); // 'video' or 'image'
    const [refreshTrigger, setRefreshTrigger] = useState(0); // To trigger re-fetch

    const handleRename = async (oldName, newName) => {
        if (!newName.endsWith(oldName.split('.').pop())) {
            newName += '.' + oldName.split('.').pop();
        }

        try {
            if (directoryHandle) {
                // Local rename
                // Determine subdirectory
                let subDirHandle = directoryHandle;
                let subDirName = '';

                if (oldName.endsWith('.mp4')) {
                    try {
                        subDirHandle = await directoryHandle.getDirectoryHandle('videos');
                        subDirName = 'videos';
                    } catch (e) {
                        // Fallback to root if videos dir doesn't exist
                        console.log("Videos dir not found, using root");
                    }
                } else if (oldName.endsWith('.png')) {
                    try {
                        subDirHandle = await directoryHandle.getDirectoryHandle('images');
                        subDirName = 'images';
                    } catch (e) {
                        // Fallback to root
                        console.log("Images dir not found, using root");
                    }
                }

                // Check if file exists in the determined directory
                try {
                    await subDirHandle.getFileHandle(oldName);
                } catch (e) {
                    // If not found in subdir, maybe it's in root?
                    if (subDirHandle !== directoryHandle) {
                        try {
                            subDirHandle = directoryHandle;
                            await subDirHandle.getFileHandle(oldName);
                        } catch (e2) {
                            throw new Error("File not found");
                        }
                    } else {
                        throw new Error("File not found");
                    }
                }

                const oldFileHandle = await subDirHandle.getFileHandle(oldName);
                // File System Access API doesn't support direct rename yet.
                // We have to copy and delete.
                const oldFile = await oldFileHandle.getFile();
                const newFileHandle = await subDirHandle.getFileHandle(newName, { create: true });
                const writable = await newFileHandle.createWritable();
                await writable.write(oldFile);
                await writable.close();
                await subDirHandle.removeEntry(oldName);

                // Rename thumbnail if exists (only for videos)
                if (oldName.endsWith('.mp4')) {
                    try {
                        // Thumbnails are usually in 'thumbnails' folder
                        const thumbDirHandle = await directoryHandle.getDirectoryHandle('thumbnails');

                        const oldThumbName = oldName.replace('.mp4', '.png');
                        const newThumbName = newName.replace('.mp4', '.png');

                        const oldThumbHandle = await thumbDirHandle.getFileHandle(oldThumbName);
                        const oldThumbFile = await oldThumbHandle.getFile();
                        const newThumbHandle = await thumbDirHandle.getFileHandle(newThumbName, { create: true });
                        const thumbWritable = await newThumbHandle.createWritable();
                        await thumbWritable.write(oldThumbFile);
                        await thumbWritable.close();
                        await thumbDirHandle.removeEntry(oldThumbName);
                    } catch (e) {
                        // Ignore thumb error - might not exist or be in root
                        console.log("Thumbnail rename failed or not found:", e);
                    }
                }
            } else {
                // API rename
                const res = await fetch(`${import.meta.env.VITE_API_URL}/api/library/rename`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ old_name: oldName, new_name: newName })
                });
                if (!res.ok) throw new Error('Failed to rename');
            }
            setRefreshTrigger(prev => prev + 1);
        } catch (err) {
            console.error("Rename failed:", err);
            alert("Failed to rename file: " + err.message);
        }
    };

    const handleDelete = async (name) => {
        try {
            if (directoryHandle) {
                // Local delete
                // Determine subdirectory
                let subDirHandle = directoryHandle;

                if (name.endsWith('.mp4')) {
                    try {
                        subDirHandle = await directoryHandle.getDirectoryHandle('videos');
                    } catch (e) {
                        // Fallback to root
                    }
                } else if (name.endsWith('.png')) {
                    try {
                        subDirHandle = await directoryHandle.getDirectoryHandle('images');
                    } catch (e) {
                        // Fallback to root
                    }
                }

                // Try to delete from subdir
                try {
                    await subDirHandle.removeEntry(name);
                } catch (e) {
                    // If failed, try root if we weren't already there
                    if (subDirHandle !== directoryHandle) {
                        await directoryHandle.removeEntry(name);
                    } else {
                        throw e;
                    }
                }

                // Delete thumbnail if exists
                if (name.endsWith('.mp4')) {
                    try {
                        const thumbDirHandle = await directoryHandle.getDirectoryHandle('thumbnails');
                        const thumbName = name.replace('.mp4', '.png');
                        await thumbDirHandle.removeEntry(thumbName);
                    } catch (e) {
                        // Ignore
                    }
                }
            } else {
                // API delete
                const res = await fetch(`${import.meta.env.VITE_API_URL}/api/library/delete`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name })
                });
                if (!res.ok) throw new Error('Failed to delete');
            }
            setRefreshTrigger(prev => prev + 1);
        } catch (err) {
            console.error("Delete failed:", err);
            alert("Failed to delete file");
        }
    };

    const filteredVideos = videos.filter(video => {
        const matchesSearch = video.name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesType = activeTab === 'all'
            ? true
            : activeTab === 'video'
                ? (video.type === 'video' || video.name.endsWith('.mp4'))
                : (video.type === 'image' || video.name.endsWith('.png'));
        return matchesSearch && matchesType;
    });

    useEffect(() => {
        let isMounted = true;
        const objectUrls = [];

        const loadVideos = async () => {
            setLoading(true);
            try {
                if (directoryHandle) {
                    const localVideos = [];

                    // Helper to read directory
                    const readDir = async (dirHandle, type) => {
                        for await (const entry of dirHandle.values()) {
                            if (entry.kind === 'file') {
                                if (type === 'video' && entry.name.endsWith('.mp4')) {
                                    const file = await entry.getFile();
                                    const videoUrl = URL.createObjectURL(file);
                                    objectUrls.push(videoUrl);

                                    let thumbnailUrl = null;
                                    try {
                                        // Try to find thumbnail in ../thumbnails/name.png
                                        // This is tricky with File System Access API as we need to navigate up and down
                                        // For simplicity, we might assume thumbnails are in a 'thumbnails' sibling folder if we are in 'videos'
                                        // Or just look for them.

                                        // Let's try to get the 'thumbnails' dir from root
                                        const thumbDir = await directoryHandle.getDirectoryHandle('thumbnails');
                                        const thumbName = entry.name.replace('.mp4', '.png');
                                        const thumbHandle = await thumbDir.getFileHandle(thumbName);
                                        const thumbFile = await thumbHandle.getFile();
                                        thumbnailUrl = URL.createObjectURL(thumbFile);
                                        objectUrls.push(thumbnailUrl);
                                    } catch (e) {
                                        // Ignore thumb error
                                    }

                                    localVideos.push({
                                        name: entry.name,
                                        url: videoUrl,
                                        thumbnail: thumbnailUrl,
                                        isLocal: true,
                                        type: 'video'
                                    });
                                } else if (type === 'image' && entry.name.endsWith('.png')) {
                                    const file = await entry.getFile();
                                    const imageUrl = URL.createObjectURL(file);
                                    objectUrls.push(imageUrl);

                                    localVideos.push({
                                        name: entry.name,
                                        url: imageUrl,
                                        thumbnail: imageUrl,
                                        isLocal: true,
                                        type: 'image'
                                    });
                                }
                            }
                        }
                    };

                    // Try to read 'videos' and 'images' subdirectories
                    try {
                        const videosDir = await directoryHandle.getDirectoryHandle('videos');
                        await readDir(videosDir, 'video');
                    } catch (e) {
                        // Fallback to root if 'videos' dir doesn't exist
                        await readDir(directoryHandle, 'video');
                    }

                    try {
                        const imagesDir = await directoryHandle.getDirectoryHandle('images');
                        await readDir(imagesDir, 'image');
                    } catch (e) {
                        // Fallback to root if 'images' dir doesn't exist
                        await readDir(directoryHandle, 'image');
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
    }, [directoryHandle, refreshTrigger]);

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
        <div className="p-4 md:p-8 h-full overflow-auto bg-zinc-950">
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 md:mb-8 gap-4">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={onToggleSidebar}
                            className="md:hidden p-2 -ml-2 text-zinc-400 hover:text-zinc-100"
                        >
                            <Menu size={20} />
                        </button>
                        <div>
                            <h2 className="text-xl font-semibold text-zinc-100">Library</h2>
                            <p className="text-zinc-500 text-xs">Your generated animations</p>
                        </div>
                    </div>

                    <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 md:gap-4">
                        {/* Tabs */}
                        <div className="flex bg-zinc-900 p-1 rounded-lg border border-zinc-800 self-start md:self-auto">
                            <button
                                onClick={() => setActiveTab('video')}
                                className={`flex-1 md:flex-none px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeTab === 'video' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
                            >
                                Videos
                            </button>
                            <button
                                onClick={() => setActiveTab('image')}
                                className={`flex-1 md:flex-none px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeTab === 'image' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
                            >
                                Images
                            </button>
                        </div>

                        <div className="relative w-full md:w-auto">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
                            <input
                                type="text"
                                placeholder="Search..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="bg-zinc-900 border border-zinc-800 text-zinc-100 text-sm rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:border-zinc-700 w-full md:w-48 transition-all"
                            />
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                    {(filteredVideos || []).map((video, idx) => (
                        <div
                            key={idx}
                            onClick={() => onSelectVideo(video.url, video.type || 'video')}
                            className="group relative aspect-video bg-zinc-900 rounded-xl overflow-hidden cursor-pointer border border-zinc-800 hover:border-zinc-700 transition-all duration-300"
                        >
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10">
                                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-zinc-950 shadow-lg transform scale-90 group-hover:scale-100 transition-transform duration-200">
                                    {video.name.endsWith('.png') || video.type === 'image' ? (
                                        <ImageIcon size={20} className="ml-0" />
                                    ) : (
                                        <Play size={20} fill="currentColor" className="ml-1" />
                                    )}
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

                            <div className="absolute top-2 right-2 flex gap-2 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity z-20">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        const newName = prompt("Enter new name:", video.name);
                                        if (newName && newName !== video.name) {
                                            handleRename(video.name, newName);
                                        }
                                    }}
                                    className="p-1.5 bg-black/60 text-white rounded-lg hover:bg-black/80 transition-colors"
                                    title="Rename"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /><path d="m15 5 4 4" /></svg>
                                </button>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (confirm(`Are you sure you want to delete "${video.name}"?`)) {
                                            handleDelete(video.name);
                                        }
                                    }}
                                    className="p-1.5 bg-red-500/80 text-white rounded-lg hover:bg-red-600 transition-colors"
                                    title="Delete"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
                                </button>
                            </div>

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
