
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Folder, Prompt, Template } from './types';
import { saveToStorage, loadFromStorage } from './services/storageService';
import Sidebar from './components/Sidebar';
import MainContent from './components/MainContent';
import Header from './components/Header';

const App: React.FC = () => {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [toasts, setToasts] = useState<{ id: number; message: string }[]>([]);

  const showToast = useCallback((message: string) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  }, []);

  useEffect(() => {
    const handler = (e: any) => showToast(e.detail);
    window.addEventListener('app-toast', handler);
    return () => window.removeEventListener('app-toast', handler);
  }, [showToast]);

  useEffect(() => {
    const data = loadFromStorage();
    setFolders(data.folders);
    setPrompts(data.prompts);
    setTemplates(data.templates);
    if (data.folders.length > 0 && !activeFolderId) {
      setActiveFolderId(data.folders[0].id);
    }
  }, []);

  useEffect(() => {
    saveToStorage(folders, prompts, templates);
  }, [folders, prompts, templates]);

  const addFolder = useCallback((name: string) => {
    setFolders(prev => {
      const nextOrder = prev.length + 1;
      const newFolder: Folder = {
        id: crypto.randomUUID(),
        name: name || `Folder ${nextOrder}`,
        order: nextOrder,
        createdAt: Date.now(),
      };
      setActiveFolderId(newFolder.id);
      showToast(`Created folder "${newFolder.name}"`);
      return [...prev, newFolder];
    });
  }, [showToast]);

  const renameFolder = useCallback((id: string, newName: string) => {
    setFolders(prev => prev.map(f => f.id === id ? { ...f, name: newName } : f));
    showToast("Folder renamed");
  }, [showToast]);

  const deleteFolder = useCallback((id: string) => {
    setFolders(prev => {
      const filtered = prev.filter(f => f.id !== id);
      const reordered = filtered.map((f, idx) => ({ 
        ...f, 
        order: idx + 1 
      }));
      return reordered;
    });
    setPrompts(prev => prev.filter(p => p.folderId !== id));
    setActiveFolderId(prevId => prevId === id ? null : prevId);
    showToast("Folder and content deleted");
  }, [showToast]);

  const addPrompt = useCallback((folderId: string, title: string, content: string) => {
    const newPrompt: Prompt = {
      id: crypto.randomUUID(),
      folderId,
      title,
      content,
      createdAt: Date.now(),
    };
    setPrompts(prev => [newPrompt, ...prev]);
    showToast("Prompt saved");
  }, [showToast]);

  const updatePrompt = useCallback((id: string, title: string, content: string) => {
    setPrompts(prev => prev.map(p => p.id === id ? { ...p, title, content } : p));
    showToast("Prompt updated");
  }, [showToast]);

  const deletePrompt = useCallback((id: string) => {
    setPrompts(prev => prev.filter(p => p.id !== id));
    showToast("Prompt deleted");
  }, [showToast]);

  const addTemplate = useCallback((title: string, content: string) => {
    const newTemplate: Template = {
      id: crypto.randomUUID(),
      title,
      content,
    };
    setTemplates(prev => [newTemplate, ...prev]);
    showToast("Prompt saved as template");
  }, [showToast]);

  const deleteTemplate = useCallback((id: string) => {
    setTemplates(prev => prev.filter(t => t.id !== id));
    showToast("Template removed");
  }, [showToast]);

  const currentFolder = useMemo(() => 
    folders.find(f => f.id === activeFolderId), 
    [folders, activeFolderId]
  );

  return (
    <div className="flex h-screen bg-[#f9fafb] text-zinc-900 overflow-hidden font-sans">
      <Sidebar 
        isOpen={isSidebarOpen} 
        folders={folders} 
        prompts={prompts}
        activeFolderId={activeFolderId} 
        onSelectFolder={setActiveFolderId}
        onAddFolder={addFolder}
        onRenameFolder={renameFolder}
        onDeleteFolder={deleteFolder}
        onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
      />
      
      <div className="flex-1 flex flex-col min-w-0">
        <Header onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} />
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          {activeFolderId && currentFolder ? (
            <MainContent 
              folder={currentFolder}
              prompts={prompts.filter(p => p.folderId === activeFolderId)}
              templates={templates}
              onAddPrompt={addPrompt}
              onUpdatePrompt={updatePrompt}
              onDeletePrompt={deletePrompt}
              onAddTemplate={addTemplate}
              onDeleteTemplate={deleteTemplate}
            />
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-zinc-400 space-y-6">
              <div className="p-6 bg-zinc-100 rounded-full">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-16 h-16 opacity-20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                </svg>
              </div>
              <div className="text-center">
                <p className="text-xl font-light text-zinc-500">No folder selected</p>
                <p className="text-sm text-zinc-400 mt-1">Create or select a folder from the sidebar to start</p>
              </div>
            </div>
          )}
        </main>
      </div>

      <div className="fixed bottom-6 right-6 z-[9999] flex flex-col space-y-2 pointer-events-none">
        {toasts.map(t => (
          <div 
            key={t.id} 
            className="bg-zinc-900 text-white px-6 py-3 rounded-2xl shadow-2xl font-semibold text-sm animate-in slide-in-from-right-4 fade-in duration-300 pointer-events-auto flex items-center space-x-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default App;
