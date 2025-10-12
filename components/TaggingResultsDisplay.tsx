import React, { useState } from 'react';
import { TaggingResultCard } from './TaggingResultCard';
import type { TaggingResult } from '../types';
import { WarningIcon, DownloadIcon, InfoIcon, TagIcon } from './icons/Icons';

interface TaggingResultsDisplayProps {
  results: TaggingResult[];
  isLoading: boolean;
  error: string | null;
  analysisPerformed: boolean;
  selectedForTagging: Set<string>;
  onToggleFileForTagging: (filePath: string) => void;
  onClearSelection: () => void;
  selectedTaggingResults: TaggingResult[];
}

const EmptyState: React.FC = () => (
  <div className="text-center p-8 border-2 border-dashed border-gray-700 rounded-lg h-full flex flex-col justify-center">
    <TagIcon className="h-12 w-12 mx-auto text-gray-600 mb-4" />
    <h3 className="text-lg font-semibold text-gray-300">Awaiting Tag Analysis</h3>
    <p className="text-gray-500 mt-1">Tagging suggestions will appear here.</p>
  </div>
);

const NoTagsFound: React.FC<{ error?: string | null }> = ({ error }) => (
  <div className="text-center p-8 border-2 border-dashed border-gray-700 rounded-lg bg-green-900/20 h-full flex flex-col justify-center">
    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto text-green-500 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
    <h3 className="text-lg font-semibold text-green-400">No New Tags Found!</h3>
    <p className="text-gray-400 mt-1">{error || "The AI didn't find any new tags for your files, or all files are already well-tagged."}</p>
  </div>
);

const RenamingHelper: React.FC<{ selectedResults: TaggingResult[]; onClear: () => void }> = ({ selectedResults, onClear }) => {
    const [scriptGenerated, setScriptGenerated] = useState(false);
    
    // Sanitize filename to remove characters not allowed in Windows filenames
    const sanitizeFilename = (name: string) => {
        return name.replace(/[<>:"/\\|?*]/g, '_');
    };

    const handleGenerateScript = () => {
        const scriptContent = [
            '@echo off',
            'echo Renaming song files with corrected tags...',
            'echo.',
            ...selectedResults.map(result => {
                const originalPath = result.originalFile.path.replace(/\//g, '\\');
                const originalFilename = originalPath.split('\\').pop() || '';
                const extension = originalFilename.split('.').pop() || 'mp3';
                const newFilename = sanitizeFilename(`${result.suggestion.artist} - ${result.suggestion.title}.${extension}`);
                return `rename "${originalPath}" "${newFilename}"`;
            }),
            'echo.',
            'echo Renaming complete.',
            'echo NOTE: This script renames files in their current location.',
            'pause',
        ].join('\r\n');

        const blob = new Blob([scriptContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'rename_songs.bat';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        setScriptGenerated(true);
        setTimeout(() => setScriptGenerated(false), 3000);
    };

    return (
        <div className="sticky bottom-0 bg-gray-900/80 backdrop-blur-md p-4 mt-4 rounded-t-lg border-t border-x border-sky-500/30">
            <div className="flex justify-between items-center">
                <h4 className="font-semibold text-sky-300">{selectedResults.length} file(s) selected for renaming</h4>
                <button onClick={onClear} className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-1 px-3 rounded-md text-sm transition-colors">
                    Clear
                </button>
            </div>
             <div className="flex gap-2 mt-3">
                <button onClick={handleGenerateScript} className="flex-grow flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-700 text-white font-bold py-2 px-3 rounded-md text-sm transition-colors">
                    <DownloadIcon className="h-5 w-5" />
                    {scriptGenerated ? 'Script Downloaded!' : 'Generate Renaming Script'}
                </button>
            </div>
             <div className="flex items-start gap-2 text-xs text-gray-400 mt-3 p-2 bg-gray-800/50 rounded-md">
                <InfoIcon className="h-5 w-5 flex-shrink-0 text-cyan-400" />
                <p>
                    This script renames the files based on the suggested tags. It does not modify the internal file metadata (ID3 tags). Download the script, place it in your main music folder, review it, and run it.
                </p>
             </div>
        </div>
    )
}

export const TaggingResultsDisplay: React.FC<TaggingResultsDisplayProps> = ({ results, isLoading, error, analysisPerformed, selectedForTagging, onToggleFileForTagging, onClearSelection, selectedTaggingResults }) => {
  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center p-8 text-center bg-gray-800 rounded-lg h-full">
          <svg className="animate-spin h-10 w-10 text-sky-400 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <h3 className="text-lg font-semibold">AI is Searching...</h3>
          <p className="text-gray-400 mt-1">Looking for song information online. This can take a moment.</p>
        </div>
      );
    }

    if (error && !results.length) {
      return (
        <div className="p-6 bg-red-900/30 border border-red-500/50 rounded-lg text-center h-full flex flex-col justify-center">
          <WarningIcon className="h-10 w-10 text-red-400 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-red-300">An Error Occurred</h3>
          <p className="text-red-400/80 mt-1 text-sm">{error}</p>
        </div>
      );
    }

    if (!analysisPerformed) {
      return <EmptyState />;
    }
    
    if (results.length === 0) {
      return <NoTagsFound error={error} />;
    }

    return (
      <div className="flex flex-col gap-4">
        {results.map((result) => (
          <TaggingResultCard 
            key={result.originalFile.id} 
            result={result} 
            isSelected={selectedForTagging.has(result.originalFile.path)}
            onToggleSelection={onToggleFileForTagging}
          />
        ))}
      </div>
    );
  };
  
  return (
    <div className="h-full flex flex-col">
        <h2 className="text-2xl font-bold text-center mb-4 text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-sky-400">Tagging Suggestions</h2>
        <div className="flex-grow overflow-y-auto pr-2 -mr-2">
            {renderContent()}
        </div>
        {selectedForTagging.size > 0 && (
            <RenamingHelper selectedResults={selectedTaggingResults} onClear={onClearSelection} />
        )}
    </div>
  )
};
