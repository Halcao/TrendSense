
import React, { useMemo, useState } from 'react';
import { ProcessedItem, ProcessingStatus, FeedbackType, FeedbackItem } from '../types';
import { CATEGORIES } from '../services/geminiService';

interface DashboardProps {
  items: ProcessedItem[];
  status: ProcessingStatus;
  refresh: () => void;
  onFeedback: (item: ProcessedItem, type: FeedbackType) => void;
  feedbackHistory: FeedbackItem[];
  loadingFeedTitle?: string;
  cancelRefining?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  items, 
  status, 
  refresh, 
  onFeedback, 
  feedbackHistory, 
  loadingFeedTitle,
  cancelRefining
}) => {
  const [showHidden, setShowHidden] = useState(false);

  const { visibleItems, hiddenItems } = useMemo(() => {
    const visible: ProcessedItem[] = [];
    const hidden: ProcessedItem[] = [];
    items.forEach(item => {
      if (item.isRelevant) visible.push(item);
      else hidden.push(item);
    });
    return { visibleItems: visible, hiddenItems: hidden };
  }, [items]);

  const sortedGroupedVisible = useMemo(() => {
    const groups: Record<string, ProcessedItem[]> = {};
    visibleItems.forEach(item => {
      const cat = item.category || 'Others';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(item);
    });

    return Object.entries(groups).sort(([a], [b]) => {
      const idxA = CATEGORIES.indexOf(a);
      const idxB = CATEGORIES.indexOf(b);
      return (idxA > -1 ? idxA : 99) - (idxB > -1 ? idxB : 99);
    });
  }, [visibleItems]);

  const getFeedbackState = (itemId: string): FeedbackType | undefined => {
    const entry = feedbackHistory.find(f => f.itemId === itemId && (f.type === 'like' || f.type === 'dislike'));
    return entry?.type;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-2xl font-bold text-slate-800">Insight Feed</h2>
        <button
          onClick={refresh}
          disabled={status !== 'idle' && status !== 'complete' && status !== 'error'}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition shadow-sm active:scale-95 no-select"
        >
          {status === 'fetching_rss' && (
            <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
          )}
          Refresh & Analyze
        </button>
      </div>
      
      {(status === 'fetching_rss' || status === 'processing_gemini' || status === 'analyzing_feedback') && (
        <div className="bg-white p-4 rounded-xl border border-blue-100 shadow-sm animate-pulse flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className="p-2 rounded-full bg-blue-50">
               <svg className="animate-spin h-5 w-5 text-blue-500" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
             </div>
             <div>
               <p className="text-sm font-semibold text-slate-800">
                 {status === 'fetching_rss' && `Fetching: ${loadingFeedTitle || 'RSS'}`}
                 {status === 'processing_gemini' && 'Gemini is analyzing content...'}
                 {status === 'analyzing_feedback' && 'Learning your preferences...'}
               </p>
             </div>
          </div>
          {status === 'processing_gemini' && cancelRefining && (
            <button onClick={cancelRefining} className="px-3 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded hover:bg-slate-200">Skip Analysis</button>
          )}
        </div>
      )}

      {sortedGroupedVisible.map(([category, catItems]) => (
        <div key={category} className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="bg-slate-50 px-6 py-3 border-b border-slate-100 flex justify-between items-center">
            <h3 className="font-bold text-slate-700 uppercase tracking-wide text-xs">{category}</h3>
            <span className="bg-slate-200 text-slate-600 text-xs px-2 py-0.5 rounded-full">{catItems.length}</span>
          </div>
          <div className="divide-y divide-slate-50">
            {catItems.map(item => {
              const feedbackState = getFeedbackState(item.id);
              return (
                <div key={item.id} className="group hover:bg-blue-50/20 transition active:bg-slate-50 p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-800">{item.tag}</span>
                    <span className="text-[10px] text-slate-400">{new Date(item.pubDate).toLocaleDateString()}</span>
                  </div>
                  <a href={item.link} target="_blank" rel="noopener noreferrer" onClick={() => onFeedback(item, 'click')} className="block">
                    <h4 className="text-base font-bold text-slate-800 group-hover:text-blue-600 leading-tight mb-2">{item.title}</h4>
                    <p className="text-slate-600 text-sm line-clamp-3 mb-3 font-light">{item.contentSnippet}</p>
                  </a>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-50">
                    <p className="text-[10px] text-slate-400 italic flex-1 truncate mr-4"><span className="font-bold text-slate-500">Gemini: </span>{item.reason}</p>
                    <div className="flex gap-1">
                       <button onClick={() => onFeedback(item, 'like')} className={`p-1.5 rounded-full ${feedbackState === 'like' ? 'text-green-600 bg-green-50' : 'text-slate-300'}`}>
                         <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" /></svg>
                       </button>
                       <button onClick={() => onFeedback(item, 'dislike')} className={`p-1.5 rounded-full ${feedbackState === 'dislike' ? 'text-red-600 bg-red-50' : 'text-slate-300'}`}>
                         <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M18 9.5a1.5 1.5 0 11-3 0v-6a1.5 1.5 0 013 0v6zM14 9.667v-5.43a2 2 0 00-1.105-1.79l-.05-.025A4 4 0 0011.055 2H5.64a2 2 0 00-1.962 1.608l-1.2 6A2 2 0 004.44 12H8v4a2 2 0 002 2 1 1 0 001-1v-.667a4 4 0 01.8-2.4l1.4-1.866a4 4 0 00.8-2.4z" /></svg>
                       </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {hiddenItems.length > 0 && (
        <div className="border border-slate-200 rounded-xl bg-slate-50 mt-8 mb-10 overflow-hidden">
          <button onClick={() => setShowHidden(!showHidden)} className="w-full px-5 py-4 flex items-center justify-between text-slate-500 font-medium">
            <span className="text-xs font-bold uppercase tracking-wider">Filtered Items ({hiddenItems.length})</span>
          </button>
          {showHidden && (
            <div className="divide-y divide-slate-100 bg-white">
              {hiddenItems.map(item => (
                <div key={item.id} className="p-4 flex items-center justify-between opacity-70">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-400 italic truncate">{item.reason}</p>
                    <p className="text-sm text-slate-700 font-semibold truncate">{item.title}</p>
                  </div>
                  <button onClick={() => onFeedback(item, 'recover_hidden')} className="text-[10px] font-bold text-orange-600 bg-orange-50 px-2 py-1 rounded-md ml-4">Restore</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
