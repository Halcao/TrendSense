import React, { useState } from 'react';
import { FeedSource } from '../types';
import { searchFeedsWithGemini } from '../services/geminiService';

interface FeedManagerProps {
  feeds: FeedSource[];
  setFeeds: React.Dispatch<React.SetStateAction<FeedSource[]>>;
  apiKey: string;
}

export const FeedManager: React.FC<FeedManagerProps> = ({ feeds, setFeeds, apiKey }) => {
  const [newUrl, setNewUrl] = useState('');
  const [searchTopic, setSearchTopic] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<{title: string, url: string}[]>([]);

  const addFeed = (url: string, title: string = 'Custom Feed') => {
    if (!url) return;
    const newFeed: FeedSource = {
      id: Date.now().toString(),
      url,
      title,
      icon: `https://www.google.com/s2/favicons?domain=${url}&sz=64`
    };
    setFeeds(prev => [...prev, newFeed]);
    setNewUrl('');
    setSearchResults(prev => prev.filter(r => r.url !== url));
  };

  const removeFeed = (id: string) => {
    setFeeds(prev => prev.filter(f => f.id !== id));
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTopic) return;
    
    if (!apiKey) {
      alert("Please configure your API Key in settings first.");
      return;
    }

    setIsSearching(true);
    const results = await searchFeedsWithGemini(searchTopic, apiKey);
    setSearchResults(results);
    setIsSearching(false);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-slate-100">
      <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 5c7.18 0 13 5.82 13 13M6 11a7 7 0 017 7m-6 0a1 1 0 11-2 0 1 1 0 012 0z" />
        </svg>
        Feed Management
      </h2>

      {/* Manual Add */}
      <div className="flex gap-2 mb-6">
        <input
          type="url"
          value={newUrl}
          onChange={(e) => setNewUrl(e.target.value)}
          placeholder="https://example.com/rss.xml"
          className="flex-1 p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
        />
        <button
          onClick={() => addFeed(newUrl)}
          className="bg-slate-800 text-white px-4 py-2 rounded-lg hover:bg-slate-700 transition"
        >
          Add URL
        </button>
      </div>

      {/* Discovery */}
      <div className="mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
        <h3 className="text-sm font-semibold text-slate-600 mb-2">Discover with Gemini Search</h3>
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            value={searchTopic}
            onChange={(e) => setSearchTopic(e.target.value)}
            placeholder="e.g., 'Latest AI Research' or 'Crypto News'"
            className="flex-1 p-2 border border-slate-300 rounded-lg text-sm"
          />
          <button
            type="submit"
            disabled={isSearching}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm disabled:opacity-50"
          >
            {isSearching ? 'Searching...' : 'Find Feeds'}
          </button>
        </form>
        {searchResults.length > 0 && (
          <div className="mt-3 space-y-2">
            {searchResults.map((result, idx) => (
              <div key={idx} className="flex items-center justify-between bg-white p-2 rounded border border-slate-200 shadow-sm">
                <div className="overflow-hidden">
                  <p className="font-medium text-slate-800 truncate">{result.title}</p>
                  <p className="text-xs text-slate-500 truncate">{result.url}</p>
                </div>
                <button
                  onClick={() => addFeed(result.url, result.title)}
                  className="ml-2 text-xs bg-green-100 text-green-700 px-2 py-1 rounded hover:bg-green-200"
                >
                  Add
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* List */}
      <div className="space-y-2">
        {feeds.map(feed => (
          <div key={feed.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg group">
            <div className="flex items-center gap-3 overflow-hidden">
              <img src={feed.icon} alt="" className="w-5 h-5 rounded-full bg-slate-200" onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/20')} />
              <span className="text-slate-700 truncate">{feed.title}</span>
              <span className="text-xs text-slate-400 truncate hidden sm:block">{feed.url}</span>
            </div>
            <button
              onClick={() => removeFeed(feed.id)}
              className="text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        ))}
        {feeds.length === 0 && <p className="text-slate-400 text-center italic py-2">No feeds added yet.</p>}
      </div>
    </div>
  );
};