import React, { useState } from 'react';
import { FilterStandard } from '../types';

interface StandardsManagerProps {
  standards: FilterStandard[];
  setStandards: React.Dispatch<React.SetStateAction<FilterStandard[]>>;
}

export const StandardsManager: React.FC<StandardsManagerProps> = ({ standards, setStandards }) => {
  const [newStandard, setNewStandard] = useState('');

  const addStandard = () => {
    if (!newStandard.trim()) return;
    setStandards(prev => [
      ...prev,
      { id: Date.now().toString(), text: newStandard, active: true }
    ]);
    setNewStandard('');
  };

  const toggleStandard = (id: string) => {
    setStandards(prev => prev.map(s => s.id === id ? { ...s, active: !s.active } : s));
  };

  const removeStandard = (id: string) => {
    setStandards(prev => prev.filter(s => s.id !== id));
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 mb-6 border border-slate-100">
      <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
        </svg>
        Filtering Standards
      </h2>
      <p className="text-sm text-slate-500 mb-4">Tell Gemini what you care about. It will filter out the noise.</p>
      
      <div className="flex gap-2 mb-4">
        <input
          type="text"
          value={newStandard}
          onChange={(e) => setNewStandard(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addStandard()}
          placeholder="e.g., 'Focus on LLM breakthroughs' or 'No politics'"
          className="flex-1 p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
        />
        <button
          onClick={addStandard}
          className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition"
        >
          Add
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {standards.map(std => (
          <div
            key={std.id}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-colors ${
              std.active ? 'bg-purple-50 border-purple-200' : 'bg-slate-50 border-slate-200 opacity-60'
            }`}
          >
            <button
              onClick={() => toggleStandard(std.id)}
              className={`text-sm font-medium ${std.active ? 'text-purple-800' : 'text-slate-500'}`}
            >
              {std.text}
            </button>
            <button
              onClick={() => removeStandard(std.id)}
              className="text-slate-400 hover:text-red-500"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};