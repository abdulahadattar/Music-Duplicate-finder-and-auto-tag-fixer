import React from 'react';
import type { DuplicateGroup } from '../types';

interface DuplicateGroupCardProps {
  group: DuplicateGroup;
  selectedFiles: Set<string>;
  onToggleSelection: (filePath: string) => void;
}

const ConfidenceBar: React.FC<{ score: number }> = ({ score }) => {
  const getBarColor = (s: number) => {
    if (s > 85) return 'bg-green-500';
    if (s > 60) return 'bg-yellow-500';
    return 'bg-orange-500';
  };

  return (
    <div className="w-full bg-gray-600 rounded-full h-2.5 my-2">
      <div
        className={`${getBarColor(score)} h-2.5 rounded-full transition-all duration-500`}
        style={{ width: `${score}%` }}
      ></div>
    </div>
  );
};

export const DuplicateGroupCard: React.FC<DuplicateGroupCardProps> = ({ group, selectedFiles, onToggleSelection }) => {
  const { duplicateFiles, confidenceScore, reasoning } = group;

  return (
    <div className="bg-gray-800/70 p-5 rounded-lg border border-gray-700/50 shadow-md backdrop-blur-sm transition-all hover:border-cyan-500/50">
      <div className="flex justify-between items-start mb-3">
        <div>
          <h3 className="font-bold text-lg text-cyan-300">Potential Duplicate Group</h3>
          <p className="text-sm text-gray-400 italic">"{reasoning}"</p>
        </div>
        <div className="text-right ml-4 flex-shrink-0">
          <p className="text-xs text-gray-400">Confidence</p>
          <p className={`text-2xl font-bold ${confidenceScore > 85 ? 'text-green-400' : confidenceScore > 60 ? 'text-yellow-400' : 'text-orange-400'}`}>
            {confidenceScore}%
          </p>
        </div>
      </div>
      <ConfidenceBar score={confidenceScore} />
      <div className="mt-4">
        <ul className="space-y-2">
          {duplicateFiles.map((filePath, index) => (
            <li key={index} className="flex items-center gap-3 text-sm bg-gray-900/50 p-2 rounded-md">
              <input
                type="checkbox"
                className="form-checkbox h-5 w-5 bg-gray-700 border-gray-600 rounded text-cyan-500 focus:ring-cyan-600 cursor-pointer"
                checked={selectedFiles.has(filePath)}
                onChange={() => onToggleSelection(filePath)}
                aria-label={`Select file ${filePath}`}
              />
              <label className="flex-1 truncate text-gray-300 cursor-pointer" title={filePath} onClick={() => onToggleSelection(filePath)}>
                {filePath}
              </label>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};