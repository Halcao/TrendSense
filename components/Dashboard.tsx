import React, { useMemo, useState } from 'react';
import { ProcessedItem, ProcessingStatus, FeedbackType, FeedbackItem } from '../types';

interface DashboardProps {
  items: ProcessedItem[];
  status: ProcessingStatus;
  refresh: () => void;
  onFeedback: (item: ProcessedItem, type: FeedbackType) => void;
  feedbackHistory: FeedbackItem[];
}

export const Dashboard: React.FC<DashboardProps> = ({ items, status, refresh, onFeedback, feedbackHistory }) => {
  const [showHidden, setShowHidden] = useState(false);

  // Split into shown and hidden
  const { visibleItems, hiddenItems } = useMemo(() => {
    const visible: ProcessedItem[] = [];
    const hidden: ProcessedItem[] = [];
    items.forEach(item => {
      if (item.isRelevant) visible.push(item);
      else hidden.push(item);
    });
    return { visibleItems: visible, hiddenItems: hidden };
  }, [items]);

  // Group Visible by Category
  const groupedVisible = useMemo(() => {
    const groups: Record<string, ProcessedItem[]> = {};
    visibleItems.forEach(item => {
      const cat = item.category || 'Uncategorized';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(item);
    });
    return groups;
  }, [visibleItems]);

  const getFeedbackState = (itemId: string): FeedbackType | undefined => {
    // Find the most recent explicit like/dislike for this item
    const entry = feedbackHistory.find(f => f.itemId === itemId && (f.type === 'like' || f.type === 'dislike'));
    return entry?.type;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold text-slate-800">Your Feed</h2>
        <button
          onClick={refresh}
          disabled={status !== 'idle' && status !== 'complete' && status !== 'error'}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition shadow-sm"
        >
          {status === 'fetching_rss' && 'Fetching RSS...'}
          {status === 'analyzing_feedback' && 'Analyzing Taste...'}
          {status === 'processing_gemini' && 'Gemini Filtering...'}
          {(status === 'idle' || status === 'complete' || status === 'error') && (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh & Refine
            </>
          )}
        </button>
      </div>
      
      {status === 'error' && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <h3 className="font-semibold text-red-800">Failed to fetch RSS feeds</h3>
            <p className="text-sm text-red-700 mt-1">
              This is often due to CORS restrictions on specific feed URLs in this environment, or the proxy service is busy. 
              You can try removing problematic feeds or trying again later.
            </p>
            <button 
              onClick={refresh}
              className="mt-2 text-sm font-semibold text-red-700 hover:text-red-900 underline"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {status === 'processing_gemini' && (
        <div className="p-8 text-center bg-white rounded-xl shadow-sm border border-blue-100 animate-pulse">
          <div className="inline-block p-3 rounded-full bg-blue-50 mb-4">
             <svg className="animate-spin h-8 w-8 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-slate-800">Gemini is reading...</h3>
          <p className="text-slate-500">Filtering content, generating tags, and learning your preferences</p>
        </div>
      )}

      {/* VISIBLE ITEMS */}
      {visibleItems.length === 0 && status === 'complete' && (
        <div className="p-10 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-300">
          No items matched your current standards. Check the Hidden Items below.
        </div>
      )}

      {Object.entries(groupedVisible).map(([category, catItems]: [string, ProcessedItem[]]) => (
        <div key={category} className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="bg-slate-50 px-6 py-3 border-b border-slate-100 flex justify-between items-center">
            <h3 className="font-bold text-slate-700 uppercase tracking-wide text-sm">{category}</h3>
            <span className="bg-slate-200 text-slate-600 text-xs px-2 py-1 rounded-full">{catItems.length}</span>
          </div>
          <div className="divide-y divide-slate-50">
            {catItems.map(item => {
              const feedbackState = getFeedbackState(item.id);
              return (
                <div key={item.id} className="group hover:bg-blue-50/30 transition">
                  <div className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-indigo-100 text-indigo-800 border border-indigo-200 font-sans tracking-wide">
                            {item.tag}
                          </span>
                          <span className="text-xs text-slate-400">{new Date(item.pubDate).toLocaleDateString()}</span>
                        </div>
                        <a 
                          href={item.link} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          onClick={() => onFeedback(item, 'click')}
                          className="block"
                        >
                          <h4 className="text-lg font-bold text-slate-800 group-hover:text-blue-600 leading-snug mb-2">
                            {item.title}
                          </h4>
                          <p className="text-slate-600 text-sm line-clamp-2 mb-3">
                            {item.contentSnippet}
                          </p>
                        </a>
                        
                        <div className="flex items-center justify-between mt-2">
                          {item.reason && (
                            <p className="text-xs text-slate-400 italic">
                              <span className="font-semibold text-slate-500">Why: </span>{item.reason}
                            </p>
                          )}
                          <div className="flex gap-2">
                             <button 
                               onClick={() => onFeedback(item, 'like')} 
                               title="Helpful" 
                               className={`p-1 rounded transition-colors ${
                                 feedbackState === 'like' 
                                   ? 'text-green-600 bg-green-100' 
                                   : 'text-slate-300 hover:text-green-500 hover:bg-green-50'
                               }`}
                             >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" />
                              </svg>
                             </button>
                             <button 
                               onClick={() => onFeedback(item, 'dislike')} 
                               title="Not Helpful" 
                               className={`p-1 rounded transition-colors ${
                                 feedbackState === 'dislike' 
                                   ? 'text-red-600 bg-red-100' 
                                   : 'text-slate-300 hover:text-red-500 hover:bg-red-50'
                               }`}
                             >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M18 9.5a1.5 1.5 0 11-3 0v-6a1.5 1.5 0 013 0v6zM14 9.667v-5.43a2 2 0 00-1.105-1.79l-.05-.025A4 4 0 0011.055 2H5.64a2 2 0 00-1.962 1.608l-1.2 6A2 2 0 004.44 12H8v4a2 2 0 002 2 1 1 0 001-1v-.667a4 4 0 01.8-2.4l1.4-1.866a4 4 0 00.8-2.4z" />
                              </svg>
                             </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* HIDDEN ITEMS */}
      {hiddenItems.length > 0 && (
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 mt-8">
          <button 
            onClick={() => setShowHidden(!showHidden)}
            className="w-full px-6 py-4 flex items-center justify-between text-slate-600 font-medium hover:bg-slate-100 transition"
          >
            <span>Hidden Items ({hiddenItems.length}) - Items filtered by Gemini</span>
            <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform ${showHidden ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
          
          {showHidden && (
            <div className="divide-y divide-slate-200 border-t border-slate-200">
              {hiddenItems.map(item => (
                <div key={item.id} className="p-4 flex gap-4 bg-white opacity-75 hover:opacity-100 transition">
                  <div className="flex-1">
                    <div className="flex gap-2 mb-1">
                      <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-500 rounded">{item.tag}</span>
                      <span className="text-xs text-slate-400">Filtered: {item.reason}</span>
                    </div>
                    <a href={item.link} target="_blank" rel="noopener noreferrer" className="text-slate-700 hover:text-blue-600 font-medium block">
                      {item.title}
                    </a>
                  </div>
                  <button 
                    onClick={() => onFeedback(item, 'recover_hidden')}
                    className="shrink-0 flex items-center gap-1 text-xs font-medium text-orange-600 bg-orange-50 px-3 py-1 rounded-lg hover:bg-orange-100 border border-orange-200 h-fit self-center"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    Show Next Time
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};