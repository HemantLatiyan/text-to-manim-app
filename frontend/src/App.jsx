import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import PreviewArea from './components/PreviewArea';
import Library from './components/Library';

import ApiKeysModal from './components/ApiKeysModal';

function App() {
  const [activeTab, setActiveTab] = useState('chat');
  const [messages, setMessages] = useState([]);
  const [code, setCode] = useState('');
  const [filename, setFilename] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [quality, setQuality] = useState('medium'); // low, medium, high
  const [model, setModel] = useState('gemini-2.5-flash'); // Default model
  const [isLoading, setIsLoading] = useState(false);
  const [isRendering, setIsRendering] = useState(false);


  // Modals state
  // Modals state
  const [showApiKeys, setShowApiKeys] = useState(false);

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

  const [previewTab, setPreviewTab] = useState('preview'); // 'preview' or 'code'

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
          model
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

  const handleSendMessage = async (prompt) => {
    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: prompt }]);
    setIsLoading(true);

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
          model: model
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
      } else if (data.error) {
        setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${data.error}` }]);
      } else {
        setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I could not generate code for that request.' }]);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages(prev => [...prev, { role: 'assistant', content: `Error communicating with the server: ${error.message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRender = async () => {
    if (!code) return;
    setIsRendering(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/render`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Gemini-Api-Key': apiKeys.google
        },
        body: JSON.stringify({ code, filename, quality, model }),
      });

      const data = await response.json();

      if (data.status === 'success') {
        const url = `${import.meta.env.VITE_API_URL}${data.video_url}`;
        setVideoUrl(url);

        // Update the last assistant message with the video URL if it matches the code
        setMessages(prev => {
          const newMessages = [...prev];
          // Find the last assistant message with matching code
          for (let i = newMessages.length - 1; i >= 0; i--) {
            if (newMessages[i].role === 'assistant' && newMessages[i].code === code) {
              newMessages[i].videoUrl = url;
              break;
            }
          }
          return newMessages;
        });
      } else {
        console.error("Render error:", data);
        alert(`Rendering failed: ${data.message}`);
      }
    } catch (error) {
      console.error("Error rendering:", error);
      alert("Error rendering video.");
    } finally {
      setIsRendering(false);
    }
  };

  const [selectedVideo, setSelectedVideo] = useState(null);

  const handleSelectVideo = (url) => {
    // Instead of switching tabs, open modal
    setSelectedVideo(url);
  };

  const handleViewResult = (viewCode, viewVideoUrl, targetTab = 'preview') => {
    setCode(viewCode);
    if (viewVideoUrl) {
      setVideoUrl(viewVideoUrl);
    } else {
      setVideoUrl('');
    }
    setPreviewTab(targetTab);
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
    <div className="flex h-screen bg-slate-950 text-slate-50 font-sans overflow-hidden relative">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} onOpenApiKeys={() => setShowApiKeys(true)} />

      {showApiKeys && (
        <ApiKeysModal
          onClose={() => setShowApiKeys(false)}
          apiKeys={apiKeys}
          setApiKeys={setApiKeys}
        />
      )}

      <main className="flex-1 flex overflow-hidden">
        {activeTab === 'chat' ? (
          <>
            <div className="w-1/2 min-w-[350px] border-r border-zinc-800">
              <ChatInterface
                messages={messages}
                onSendMessage={handleSendMessage}
                isLoading={isLoading}
                quality={quality}
                setQuality={setQuality}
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
              />
            </div>
            <div className="w-1/2 flex-1">
              <PreviewArea
                code={code}
                videoUrl={videoUrl}
                isRendering={isRendering}
                onRender={handleRender}
                activeTab={previewTab}
                onTabChange={setPreviewTab}
              />
            </div>
          </>
        ) : (
          <div className="w-full h-full">
            <Library onSelectVideo={handleSelectVideo} />
          </div>
        )}
      </main>

      {/* Video Modal */}
      {selectedVideo && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-8" onClick={() => setSelectedVideo(null)}>
          <div className="relative w-full max-w-5xl aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-zinc-800" onClick={e => e.stopPropagation()}>
            <video
              src={`${import.meta.env.VITE_API_URL}${selectedVideo}`}
              controls
              autoPlay
              className="w-full h-full"
            />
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
