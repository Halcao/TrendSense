
import React, { useState, useEffect, useRef } from 'react';
import { FeedManager } from './components/FeedManager';
import { StandardsManager } from './components/StandardsManager';
import { Dashboard } from './components/Dashboard';
import { FeedbackHistory } from './components/FeedbackHistory';
import { ConfigManager } from './components/ConfigManager';
import { FeedSource, FilterStandard, ProcessedItem, ProcessingStatus, FeedbackItem, FeedbackType, RSSItem } from './types';
import { fetchAllFeedsWithProgress } from './services/rssService';
import { processFeedWithGemini, analyzeFeedback } from './services/geminiService';

const DEFAULT_FEEDS: FeedSource[] = [
  { id: '1', title: 'Hacker News', url: 'https://hnrss.org/frontpage' },
  { id: '2', title: 'OpenAI Blog', url: 'https://openai.com/blog/rss.xml' }
];

const DEFAULT_STANDARDS: FilterStandard[] = [
  { id: '1', text: 'AI and Large Language Models', active: true },
  { id: '2', text: 'Significant technological breakthroughs', active: true },
  { id: '3', text: 'Ignore routine maintenance or minor bug fixes', active: true }
];

export default function App() {
  const [feeds, setFeeds] = useState<FeedSource[]>(() => {
    const saved = localStorage.getItem('rss_feeds');
    return saved ? JSON.parse(saved) : DEFAULT_FEEDS;
  });

  const [standards, setStandards] = useState<FilterStandard[]>(() => {
    const saved = localStorage.getItem('rss_standards');
    return saved ? JSON.parse(saved) : DEFAULT_STANDARDS;
  });

  const [feedbackHistory, setFeedbackHistory] = useState<FeedbackItem[]>(() => {
    const saved = localStorage.getItem('rss_feedback');
    return saved ? JSON.parse(saved) : [];
  });

  const [model, setModel] = useState<string>(() => {
    return localStorage.getItem('gemini_model') || "gemini-flash-lite-latest";
  });

  const [customApiKey, setCustomApiKey] = useState<string>(() => {
    return localStorage.getItem('custom_api_key') || "";
  });
  
  const [items, setItems] = useState<ProcessedItem[]>([]);
  const [status, setStatus] = useState<ProcessingStatus>('idle');
  const [loadingFeedTitle, setLoadingFeedTitle] = useState<string>('');
  const [showSettings, setShowSettings] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  
  const refiningAbortController = useRef<boolean>(false);

  useEffect(() => {
    localStorage.setItem('rss_feeds', JSON.stringify(feeds));
  }, [feeds]);

  useEffect(() => {
    localStorage.setItem('rss_standards', JSON.stringify(standards));
  }, [standards]);

  useEffect(() => {
    localStorage.setItem('rss_feedback', JSON.stringify(feedbackHistory));
  }, [feedbackHistory]);

  useEffect(() => {
    localStorage.setItem('gemini_model', model);
  }, [model]);

  useEffect(() => {
    localStorage.setItem('custom_api_key', customApiKey);
  }, [customApiKey]);

  const refreshFeed = async () => {
    if (feeds.length === 0) return;
    refiningAbortController.current = false;
    
    if (feedbackHistory.length > 5) {
      setStatus('analyzing_feedback');
      const newSuggestions = await analyzeFeedback(feedbackHistory, standards, model, customApiKey);
      const uniqueSuggestions = newSuggestions.filter(s => !standards.some(std => std.text === s));
      setSuggestions(uniqueSuggestions);
    }

    setStatus('fetching_rss');
    const rssItems = await fetchAllFeedsWithProgress(feeds, (title) => setLoadingFeedTitle(title));
    
    if (rssItems.length === 0) {
      setStatus('error');
      return;
    }

    const rawProcessed: ProcessedItem[] = rssItems.map(item => ({
      ...item,
      category: 'Others',
      tag: 'Raw',
      relevanceScore: 50,
      reason: 'Awaiting AI Analysis...',
      isRelevant: true
    }));

    setItems(rawProcessed);
    setStatus('processing_gemini');
    
    try {
      const refined = await processFeedWithGemini(rssItems, standards, model, customApiKey);
      
      if (refiningAbortController.current) {
        setStatus('complete');
        return;
      }
      
      if (refined.length > 0) {
        setItems(refined);
        setStatus('complete');
      } else {
        setStatus('complete');
      }
    } catch (e) {
      console.error("Refining failed", e);
      setStatus('complete');
    }
  };

  const cancelRefining = () => {
    refiningAbortController.current = true;
    setStatus('complete');
  };

  const handleFeedback = (item: ProcessedItem, type: FeedbackType) => {
    if (type === 'click') {
      const feedback: FeedbackItem = {
        id: Date.now().toString(),
        itemId: item.id,
        itemTitle: item.title,
        itemCategory: item.category,
        type,
        timestamp: Date.now()
      };
      setFeedbackHistory(prev => [feedback, ...prev].slice(0, 100));
      return;
    }

    setFeedbackHistory(prev => {
      const existingIndex = prev.findIndex(f => f.itemId === item.id && (f.type === 'like' || f.type === 'dislike'));
      const existing = existingIndex !== -1 ? prev[existingIndex] : null;
      let newHistory = [...prev];
      if (existing && existing.type === type) {
        newHistory.splice(existingIndex, 1);
      } else {
        if (existing) newHistory.splice(existingIndex, 1);
        const feedback: FeedbackItem = {
          id: Date.now().toString(),
          itemId: item.id,
          itemTitle: item.title,
          itemCategory: item.category,
          type,
          timestamp: Date.now()
        };
        newHistory = [feedback, ...newHistory];
      }
      return newHistory.slice(0, 100);
    });

    if (type === 'recover_hidden') {
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, isRelevant: true } : i));
    }
  };

  const acceptSuggestion = (text: string) => {
    setStandards(prev => [...prev, { id: Date.now().toString(), text, active: true }]);
    setSuggestions(prev => prev.filter(s => s !== text));
  };

  const clearHistory = () => {
    setFeedbackHistory([]);
    setShowFeedbackModal(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 no-select">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-tr from-blue-600 to-indigo-600 text-white p-2 rounded-lg shadow-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800">Gemini RSS</h1>
          </div>
          <div className="flex items-center gap-2">
             <button
              onClick={() => setShowFeedbackModal(true)}
              className="p-2 text-slate-500 hover:text-blue-600 rounded-lg transition"
              title="View History"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2z" />
              </svg>
            </button>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className={`p-2 rounded-lg transition active:scale-95 ${showSettings ? 'bg-slate-100 text-blue-600' : 'text-slate-500 hover:text-slate-800'}`}
              title="Settings"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {showSettings && (
          <div className="animate-in fade-in slide-in-from-top-4 duration-300">
            <ConfigManager model={model} setModel={setModel} apiKey={customApiKey} setApiKey={setCustomApiKey} />
            <div className="grid md:grid-cols-2 gap-6">
              <FeedManager feeds={feeds} setFeeds={setFeeds} apiKey={customApiKey} />
              <StandardsManager standards={standards} setStandards={setStandards} />
            </div>
            <div className="h-px bg-slate-200 my-8" />
          </div>
        )}

        {suggestions.length > 0 && (
          <div className="mb-6 bg-blue-50 border border-blue-100 p-4 rounded-xl shadow-sm">
            <div className="flex items-start gap-3">
               <div className="bg-white p-2 rounded-full shadow-sm text-blue-600">
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                </svg>
               </div>
               <div className="flex-1">
                 <h3 className="font-semibold text-slate-800">Suggested Smart Standards</h3>
                 <div className="flex flex-wrap gap-2 mt-2">
                   {suggestions.map((s, i) => (
                     <div key={i} className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-blue-200 shadow-sm">
                       <span className="text-sm font-medium text-slate-700">{s}</span>
                       <button onClick={() => acceptSuggestion(s)} className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200 transition">
                         Add
                       </button>
                     </div>
                   ))}
                 </div>
               </div>
               <button onClick={() => setSuggestions([])} className="p-1 text-slate-400 hover:text-slate-600">
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                   <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                 </svg>
               </button>
            </div>
          </div>
        )}

        <Dashboard 
          items={items} 
          status={status} 
          refresh={refreshFeed} 
          onFeedback={handleFeedback}
          feedbackHistory={feedbackHistory}
          loadingFeedTitle={loadingFeedTitle}
          cancelRefining={cancelRefining}
        />
      </main>

      {showFeedbackModal && (
        <FeedbackHistory history={feedbackHistory} onClose={() => setShowFeedbackModal(false)} clearHistory={clearHistory} />
      )}
    </div>
  );
}
