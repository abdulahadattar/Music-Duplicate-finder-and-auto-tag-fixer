import React from 'react';
import type { TaggingResult } from '../types';
import { MusicNoteIcon } from './icons/Icons';

interface TaggingResultCardProps {
  result: TaggingResult;
  isSelected: boolean;
  onToggleSelection: (filePath: string) => void;
}

const InfoRow: React.FC<{ label: string, value?: string, valueClass?: string }> = ({ label, value, valueClass }) => (
    <div className="grid grid-cols-3 gap-2">
        <span className="text-gray-400 font-semibold text-right">{label}:</span>
        <span className={`col-span-2 truncate ${valueClass || 'text-gray-200'}`} title={value}>{value || 'N/A'}</span>
    </div>
)

export const TaggingResultCard: React.FC<TaggingResultCardProps> = ({ result, isSelected, onToggleSelection }) => {
  const { originalFile, suggestion } = result;

  return (
    <div className={`bg-gray-800/70 p-4 rounded-lg border shadow-md backdrop-blur-sm transition-all ${isSelected ? 'border-sky-500/70 ring-2 ring-sky-500/30' : 'border-gray-700/50 hover:border-sky-500/50'}`}>
      <div className="flex gap-4 items-start">
        <div className="flex-shrink-0 pt-1">
            <input
                type="checkbox"
                className="form-checkbox h-6 w-6 bg-gray-700 border-gray-600 rounded text-sky-500 focus:ring-sky-600 cursor-pointer"
                checked={isSelected}
                onChange={() => onToggleSelection(originalFile.path)}
                aria-label={`Select file ${originalFile.path} for renaming`}
            />
        </div>

        <div className="flex-grow overflow-hidden">
            <div className="flex items-center gap-2 mb-3">
                <MusicNoteIcon className="h-5 w-5 text-gray-500" />
                <p className="font-mono text-xs text-gray-400 truncate" title={originalFile.path}>
                    {originalFile.path}
                </p>
            </div>
            
            <div className="grid md:grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {/* Original Info */}
                <div>
                    <h4 className="font-bold text-gray-500 mb-1 border-b border-gray-700 pb-1">Original</h4>
                    <InfoRow label="Title" value={originalFile.tags?.title} />
                    <InfoRow label="Artist" value={originalFile.tags?.artist} />
                </div>
                {/* Suggested Info */}
                <div>
                    <h4 className="font-bold text-sky-400 mb-1 border-b border-gray-700 pb-1">Suggestion</h4>
                    <InfoRow label="Title" value={suggestion.title} valueClass="text-sky-300 font-semibold" />
                    <InfoRow label="Artist" value={suggestion.artist} valueClass="text-sky-300 font-semibold" />
                    <InfoRow label="Album" value={suggestion.album} valueClass="text-sky-300" />
                </div>
            </div>
        </div>

      </div>
    </div>
  );
};
