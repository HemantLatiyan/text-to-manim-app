import React, { useState, useEffect, useMemo } from 'react';
import { get, set } from 'idb-keyval';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import PreviewArea from './components/PreviewArea';
import Library from './components/Library';

import ApiKeysModal from './components/ApiKeysModal';

// Detect Safari browser (doesn't support File System Access API)
const isSafari = () => {
  const ua = navigator.userAgent.toLowerCase();
  return ua.includes('safari') && !ua.includes('chrome') && !ua.includes('chromium');
};

function App() {
  const [activeTab, setActiveTab] = useState('chat');
  const [messages, setMessages] = useState([]);
  const [code, setCode] = useState('');
  const [filename, setFilename] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [mediaType, setMediaType] = useState('video'); // 'video' or 'image'
  const [quality, setQuality] = useState('medium'); // low, medium, high
  const [outputType, setOutputType] = useState('video'); // 'video' or 'image'
  const [isSocialMedia, setIsSocialMedia] = useState(false);
  const [model, setModel] = useState('gemini-2.5-flash'); // Default model
  const [mobileTab, setMobileTab] = useState('chat'); // 'chat' or 'preview'
  const [loadingStage, setLoadingStage] = useState('idle'); // 'idle', 'generating', 'rendering', 'complete', 'error'
  const [isLoading, setIsLoading] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);


  // Modals state
  // Modals state
  const [showApiKeys, setShowApiKeys] = useState(false);
  const [directoryHandle, setDirectoryHandle] = useState(null);
  const [folderPermission, setFolderPermission] = useState('none'); // 'none', 'prompt', 'granted'

  // Load directory handle from IDB on mount
  useEffect(() => {
    const loadHandle = async () => {
      try {
        const handle = await get('directoryHandle');
        if (handle) {
          setDirectoryHandle(handle);
          const perm = await handle.queryPermission({ mode: 'readwrite' });
          setFolderPermission(perm);
        }
      } catch (err) {
        console.error("Error loading directory handle:", err);
      }
    };
    loadHandle();
  }, []);

  const handleConnectFolder = async () => {
    // Check if Safari - show warning
    if (isSafari()) {
      alert('Safari does not support the Connect Folder feature.\n\nPlease use Chrome, Edge, or another Chromium-based browser for automatic folder saving.\n\nOn Safari, you can still download files individually using the download button.');
      return;
    }

    try {
      // If we already have a handle (from IDB), try to verify permission first
      if (directoryHandle) {
        const perm = await directoryHandle.queryPermission({ mode: 'readwrite' });
        if (perm === 'granted') {
          setFolderPermission('granted');
          // Ensure subfolders exist
          await ensureSubfolders(directoryHandle);
          return; // Already connected
        }
        if (perm === 'prompt') {
          const newPerm = await directoryHandle.requestPermission({ mode: 'readwrite' });
          setFolderPermission(newPerm);
          if (newPerm === 'granted') {
            // Ensure subfolders exist
            await ensureSubfolders(directoryHandle);
            return; // Reconnected
          }
        }
      }

      // If no handle or permission denied, ask for new folder
      const handle = await window.showDirectoryPicker({ mode: 'readwrite' });
      setDirectoryHandle(handle);
      setFolderPermission('granted');
      await set('directoryHandle', handle);

      // Create subfolders
      await ensureSubfolders(handle);
    } catch (err) {
      console.error("Error connecting folder:", err);
    }
  };

  const ensureSubfolders = async (handle) => {
    try {
      await handle.getDirectoryHandle('videos', { create: true });
      await handle.getDirectoryHandle('images', { create: true });
      await handle.getDirectoryHandle('thumbnails', { create: true });
      console.log("Created/verified subfolders: videos, images, thumbnails");
    } catch (err) {
      console.error("Error creating subfolders:", err);
    }
  };

  // API Keys state
  const [apiKeys, setApiKeys] = useState(() => {
    const saved = localStorage.getItem('api_keys');
    return saved ? JSON.parse(saved) : { google: localStorage.getItem('gemini_api_key') || '' };
  });

  useEffect(() => {
    localStorage.setItem('api_keys', JSON.stringify(apiKeys));
    // Sync legacy key for backward compatibility if needed, or just use the object
    if (apiKeys.google) {
      localStorage.setItem('gemini_api_key', apiKeys.google);
    }
  }, [apiKeys]);


  // History Management
  const [sessions, setSessions] = useState(() => {
    const saved = localStorage.getItem('chat_sessions');
    return saved ? JSON.parse(saved) : [];
  });
  const [currentSessionId, setCurrentSessionId] = useState(() => {
    return Date.now().toString();
  });

  useEffect(() => {
    localStorage.setItem('chat_sessions', JSON.stringify(sessions));
  }, [sessions]);

  // Auto-save current session
  useEffect(() => {
    if (messages.length > 0) {
      setSessions(prev => {
        const existingIndex = prev.findIndex(s => s.id === currentSessionId);
        const sessionData = {
          id: currentSessionId,
          title: messages[0].content.slice(0, 50) + (messages[0].content.length > 50 ? '...' : ''),
          date: new Date().toISOString(),
          messages,
          code,
          filename,
          videoUrl,
          model,
          isSocialMedia
        };

        if (existingIndex >= 0) {
          const newSessions = [...prev];
          newSessions[existingIndex] = sessionData;
          return newSessions;
        } else {
          return [sessionData, ...prev];
        }
      });
    }
  }, [messages, code, filename, videoUrl, model, currentSessionId]);

  // Legacy handler removed/updated
  const handleApiKeyChange = (newKey) => {
    setApiKeys(prev => ({ ...prev, google: newKey }));
  };

  const handleSendMessage = async (prompt, isSocialMedia = false) => {
    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: prompt }]);
    setIsLoading(true);
    setLoadingStage('generating');
    setIsSocialMedia(isSocialMedia); // Update state

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Gemini-Api-Key': apiKeys.google // TODO: Dynamic key based on provider
        },
        body: JSON.stringify({
          prompt,
          previous_code: code, // Send current code as context for modification
          model: model,
          is_social_media: isSocialMedia
        }),
      });

      const data = await response.json();

      if (data.code) {
        setCode(data.code);
        setFilename(data.filename || 'animation');
        // Store code in message history so we can retrieve it later
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `I generated the code for "${data.filename || 'your animation'}".`,
          code: data.code,
          filename: data.filename
        }]);

        // Auto-render
        setLoadingStage('rendering');
        await handleRender(data.code, data.filename || 'animation', isSocialMedia); // Pass code directly to avoid stale state

      } else if (data.error) {
        setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${data.error}` }]);
        setLoadingStage('error');
      } else {
        setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I could not generate code for that request.' }]);
        setLoadingStage('error');
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages(prev => [...prev, { role: 'assistant', content: `Error communicating with the server: ${error.message}` }]);
      setLoadingStage('error');
    } finally {
      setIsLoading(false);
      if (loadingStage !== 'rendering') { // If we didn't start rendering, reset to idle (or error state persists until next action? let's just keep it simple)
        // Actually, if we are rendering, handleRender will manage the state. 
        // If we are NOT rendering (error or no code), we should reset or leave it.
        // Let's rely on handleRender to set it to complete/idle.
        if (!code) setLoadingStage('idle');
      }
    }
  };

  const handleRender = async (codeToRender = code, filenameToRender = filename, socialMediaOverride = isSocialMedia) => {
    if (!codeToRender) return;
    setIsRendering(true);
    setLoadingStage('rendering');
    setMobileTab('preview'); // Switch to preview on mobile

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/render`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Gemini-Api-Key': apiKeys.google
        },
        body: JSON.stringify({
          code: codeToRender,
          filename: filenameToRender,
          quality,
          model,
          output_type: outputType,
          is_social_media: socialMediaOverride
        }),
      });

      const data = await response.json();

      if (data.status === 'success') {
        const url = `${import.meta.env.VITE_API_URL}${data.video_url}`;
        setVideoUrl(url);
        setLoadingStage('complete');

        // Update the last assistant message with the video URL if it matches the code
        setMessages(prev => {
          const newMessages = [...prev];
          // Find the last assistant message with matching code
          for (let i = newMessages.length - 1; i >= 0; i--) {
            if (newMessages[i].role === 'assistant' && newMessages[i].code === codeToRender) {
              newMessages[i].videoUrl = url;
              newMessages[i].outputType = outputType; // Store output type
              newMessages[i].isSocialMedia = socialMediaOverride;
              break;
            }
          }
          return newMessages;
        });

        // Save to local folder if connected
        if (directoryHandle && folderPermission === 'granted') {
          try {
            if (outputType === 'image') {
              // Ensure 'images' subdirectory exists
              const imagesDir = await directoryHandle.getDirectoryHandle('images', { create: true });

              // Fetch image blob
              const mediaRes = await fetch(url);
              const mediaBlob = await mediaRes.blob();

              const fileHandle = await imagesDir.getFileHandle(`${filenameToRender}.png`, { create: true });
              const writable = await fileHandle.createWritable();
              await writable.write(mediaBlob);
              await writable.close();
            } else {
              // Ensure 'videos' and 'thumbnails' subdirectories exist
              const videosDir = await directoryHandle.getDirectoryHandle('videos', { create: true });
              const thumbnailsDir = await directoryHandle.getDirectoryHandle('thumbnails', { create: true });

              // Fetch media and thumbnail blobs
              const thumbnailUrl = url.replace('/videos/', '/thumbnails/').replace('.mp4', '.png');
              const mediaRes = await fetch(url);
              const thumbRes = await fetch(thumbnailUrl);
              const mediaBlob = await mediaRes.blob();
              const thumbBlob = await thumbRes.blob();

              // Save video
              const videoFileHandle = await videosDir.getFileHandle(`${filenameToRender}.mp4`, { create: true });
              const videoWritable = await videoFileHandle.createWritable();
              await videoWritable.write(mediaBlob);
              await videoWritable.close();

              // Save thumbnail
              const thumbFileHandle = await thumbnailsDir.getFileHandle(`${filenameToRender}.png`, { create: true });
              const thumbWritable = await thumbFileHandle.createWritable();
              await thumbWritable.write(thumbBlob);
              await thumbWritable.close();
            }

            console.log("Saved to local folder");
          } catch (err) {
            console.error("Error saving to local folder:", err);
            // alert("Failed to save to local folder: " + err.message); // Suppress alert for better UX
          }
        }
      } else {
        console.error("Render error:", data);
        alert(`Rendering failed: ${data.message}`);
        setLoadingStage('error');
      }
    } catch (error) {
      console.error("Error rendering:", error);
      alert("Error rendering video.");
      setLoadingStage('error');
    } finally {
      setIsRendering(false);
      // Keep 'complete' state for a bit or reset? 
      // Let's reset to idle after a short delay so the UI can show "Done!"
      setTimeout(() => setLoadingStage('idle'), 3000);
    }
  };

  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedMediaType, setSelectedMediaType] = useState('video');
  const [selectedIsPortrait, setSelectedIsPortrait] = useState(false);

  const handleSelectVideo = (url, type = 'video', isPortrait = false) => {
    // Instead of switching tabs, open modal
    setSelectedVideo(url);
    setSelectedMediaType(type);
    setSelectedIsPortrait(isPortrait);
  };

  // Pause preview video when modal opens
  useEffect(() => {
    if (selectedVideo) {
      // Pause all videos except the one in the modal
      const videos = document.querySelectorAll('video');
      videos.forEach(video => {
        if (!video.closest('.z-50')) { // Not in modal (modal has z-50)
          video.pause();
        }
      });
    }
  }, [selectedVideo]);

  const handleViewResult = (viewCode, viewVideoUrl, type = 'video') => {
    setCode(viewCode);
    if (viewVideoUrl) {
      setVideoUrl(viewVideoUrl);
      setMediaType(type);
      setMobileTab('preview'); // Switch to preview on mobile
    } else {
      setVideoUrl('');
    }
  };

  const handleNewChat = () => {
    setCode('');
    setFilename('');
    setVideoUrl('');
    setMessages([]);
    setCurrentSessionId(Date.now().toString());
  };

  const handleLoadSession = (session) => {
    setCurrentSessionId(session.id);
    setMessages(session.messages);
    setCode(session.code || '');
    setFilename(session.filename || '');
    setVideoUrl(session.videoUrl || '');
    setMediaType(session.outputType || 'video');
    setIsSocialMedia(session.isSocialMedia || false);
    setModel(session.model || 'gemini-2.5-flash');
  };

  const handleDeleteSession = (e, sessionId) => {
    e.stopPropagation();
    setSessions(prev => prev.filter(s => s.id !== sessionId));
    if (currentSessionId === sessionId) {
      handleNewChat();
    }
  };



  return (
    <div className="flex flex-col md:flex-row h-dvh bg-slate-950 text-slate-50 font-sans overflow-hidden relative">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setMobileTab('chat'); // Reset to chat view when switching main tabs
          setIsSidebarOpen(false); // Close sidebar on selection
        }}
        onOpenApiKeys={() => setShowApiKeys(true)}
        onConnectFolder={handleConnectFolder}
        folderPermission={folderPermission}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        isSafari={isSafari()}
      />

      {/* Reconnection Prompt Banner */}
      {folderPermission === 'prompt' && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-amber-500/10 border border-amber-500/20 text-amber-200 px-4 py-2 rounded-full flex items-center gap-3 backdrop-blur-md shadow-lg animate-in fade-in slide-in-from-top-4">
          <span className="text-sm font-medium">Local folder disconnected</span>
          <button
            onClick={handleConnectFolder}
            className="text-xs bg-amber-500 text-black px-3 py-1 rounded-full font-bold hover:bg-amber-400 transition-colors"
          >
            Reconnect
          </button>
        </div>
      )}

      {showApiKeys && (
        <ApiKeysModal
          onClose={() => setShowApiKeys(false)}
          apiKeys={apiKeys}
          setApiKeys={setApiKeys}
        />
      )}

      <main className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {activeTab === 'chat' ? (
          <>
            <div className={`w-full md:w-1/2 min-w-[350px] border-r border-zinc-800 h-full ${mobileTab === 'chat' ? 'block' : 'hidden md:block'}`}>
              <ChatInterface
                messages={messages}
                onSendMessage={handleSendMessage}
                isLoading={isLoading}
                loadingStage={loadingStage}
                quality={quality}
                setQuality={setQuality}
                outputType={outputType}
                setOutputType={setOutputType}
                model={model}
                setModel={setModel}
                onViewResult={handleViewResult}
                onNewChat={handleNewChat}
                apiKeys={apiKeys}
                setApiKeys={setApiKeys}
                sessions={sessions}
                currentSessionId={currentSessionId}
                onLoadSession={handleLoadSession}
                onDeleteSession={handleDeleteSession}
                onToggleSidebar={() => setIsSidebarOpen(true)}
              />
            </div>
            <div className={`w-full md:w-1/2 flex-1 h-full ${mobileTab === 'preview' ? 'block' : 'hidden md:block'}`}>
              <PreviewArea
                code={code}
                videoUrl={videoUrl}
                mediaType={mediaType}
                outputType={outputType}
                isRendering={isRendering}
                onRender={() => handleRender(code, filename, isSocialMedia)}
                activeTab="preview"
                isSocialMedia={isSocialMedia}
                onEnlarge={(url, type) => handleSelectVideo(url, type, isSocialMedia)}
                onBack={() => setMobileTab('chat')}
              />
            </div>
          </>
        ) : (
          <div className="w-full h-full">
            <Library
              onSelectVideo={handleSelectVideo}
              directoryHandle={folderPermission === 'granted' ? directoryHandle : null}
              onToggleSidebar={() => setIsSidebarOpen(true)}
            />
          </div>
        )}
      </main>

      {/* Video Modal */}
      {selectedVideo && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-8" onClick={() => setSelectedVideo(null)}>
          <div
            className={`relative w-full bg-black rounded-2xl overflow-hidden shadow-2xl border border-zinc-800 flex items-center justify-center ${selectedMediaType === 'image' || selectedVideo.endsWith('.png')
              ? 'max-w-3xl aspect-square'
              : selectedIsPortrait
                ? 'max-w-xl max-h-[90vh] aspect-[9/16]'
                : 'max-w-5xl aspect-video'
              }`}
            onClick={e => e.stopPropagation()}
          >
            {selectedMediaType === 'image' || selectedVideo.endsWith('.png') ? (
              <img
                src={selectedVideo.startsWith('blob:') || selectedVideo.startsWith('http') ? selectedVideo : `${import.meta.env.VITE_API_URL}${selectedVideo}`}
                alt="Preview"
                className="w-full h-full object-contain"
              />
            ) : (
              <video
                src={selectedVideo.startsWith('blob:') || selectedVideo.startsWith('http') ? selectedVideo : `${import.meta.env.VITE_API_URL}${selectedVideo}`}
                controls
                autoPlay
                className="w-full h-full"
              />
            )}
            <button
              onClick={() => setSelectedVideo(null)}
              className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
