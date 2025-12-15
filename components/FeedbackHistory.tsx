import React, { useMemo } from 'react';
import { FeedbackItem } from '../types';

interface FeedbackHistoryProps {
  history: FeedbackItem[];
  onClose: () => void;
  clearHistory: () => void;
}

export const FeedbackHistory: React.FC<FeedbackHistoryProps> = ({ history, onClose, clearHistory }) => {
  const stats = useMemo(() => {
    return {
      total: history.length,
      likes: history.filter(f => f.type === 'like' || f.type === 'recover_hidden').length,
      dislikes: history.filter(f => f.type === 'dislike').length,
      clicks: history.filter(f => f.type === 'click').length,
    };
  }, [history]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <h2 className="text-lg font-bold text-slate-800">Feedback History</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-4 grid grid-cols-3 gap-4 border-b border-slate-100">
          <div className="text-center p-3 bg-green-50 rounded-lg">
            <div className="text-2xl font-bold text-green-600">{stats.likes}</div>
            <div className="text-xs text-green-800 uppercase tracking-wide font-semibold">Positive</div>
          </div>
          <div className="text-center p-3 bg-red-50 rounded-lg">
            <div className="text-2xl font-bold text-red-600">{stats.dislikes}</div>
            <div className="text-xs text-red-800 uppercase tracking-wide font-semibold">Negative</div>
          </div>
          <div className="text-center p-3 bg-blue-50 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{stats.clicks}</div>
            <div className="text-xs text-blue-800 uppercase tracking-wide font-semibold">Reads</div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {history.length === 0 ? (
            <p className="text-center text-slate-400 py-8">No feedback recorded yet.</p>
          ) : (
            history.map((item) => (
              <div key={item.id} className="flex items-start gap-3 text-sm border-b border-slate-50 pb-2 last:border-0">
                <span className={`shrink-0 mt-0.5 w-2 h-2 rounded-full ${
                  item.type === 'like' || item.type === 'recover_hidden' ? 'bg-green-500' :
                  item.type === 'dislike' ? 'bg-red-500' : 'bg-blue-400'
                }`} />
                <div className="flex-1">
                  <div className="flex justify-between">
                    <span className={`font-semibold capitalize ${
                        item.type === 'like' || item.type === 'recover_hidden' ? 'text-green-700' :
                        item.type === 'dislike' ? 'text-red-700' : 'text-blue-700'
                    }`}>
                      {item.type.replace('_', ' ')}
                    </span>
                    <span className="text-slate-400 text-xs">
                       {new Date(item.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                  </div>
                  <p className="text-slate-600 line-clamp-1">{item.itemTitle}</p>
                  <p className="text-xs text-slate-400">{item.itemCategory}</p>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button 
            onClick={clearHistory}
            className="text-sm text-red-500 hover:text-red-700 hover:underline px-4"
          >
            Clear History
          </button>
          <button 
            onClick={onClose}
            className="bg-slate-800 text-white px-4 py-2 rounded-lg hover:bg-slate-700 transition text-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
