import React, { useState } from 'react';
import { DuplicateGroupCard } from './DuplicateGroupCard';
import type { DuplicateGroup } from '../types';
import { SearchIcon, WarningIcon, DownloadIcon, InfoIcon } from './icons/Icons';

interface ResultsDisplayProps {
  groups: DuplicateGroup[];
  isLoading: boolean;
  error: string | null;
  analysisPerformed: boolean;
  selectedForDeletion: Set<string>;
  onToggleFileForDeletion: (filePath: string) => void;
  onClearSelection: () => void;
}

const EmptyState: React.FC = () => (
  <div className="text-center p-8 border-2 border-dashed border-gray-700 rounded-lg h-full flex flex-col justify-center">
    <SearchIcon className="h-12 w-12 mx-auto text-gray-600 mb-4" />
    <h3 className="text-lg font-semibold text-gray-300">Awaiting Analysis</h3>
    <p className="text-gray-500 mt-1">Results of the duplicate scan will appear here.</p>
  </div>
);

const NoDuplicatesFound: React.FC = () => (
  <div className="text-center p-8 border-2 border-dashed border-gray-700 rounded-lg bg-green-900/20 h-full flex flex-col justify-center">
    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto text-green-500 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
    <h3 className="text-lg font-semibold text-green-400">No Duplicates Found!</h3>
    <p className="text-gray-400 mt-1">The AI analysis completed successfully and found no potential duplicates.</p>
  </div>
);

const DeletionHelper: React.FC<{ selectedPaths: string[]; onClear: () => void }> = ({ selectedPaths, onClear }) => {
    const [scriptGenerated, setScriptGenerated] = useState(false);
    
    const handleGenerateScript = () => {
        const scriptContent = [
            '@echo off',
            'echo Deleting duplicate song files...',
            'echo.',
            ...selectedPaths.map(path => `del "${path.replace(/\//g, '\\')}"`),
            'echo.',
            'echo Deletion complete.',
            'pause',
        ].join('\r\n');

        const blob = new Blob([scriptContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'delete_duplicates.bat';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        setScriptGenerated(true);
        setTimeout(() => setScriptGenerated(false), 3000);
    };

    return (
        <div className="sticky bottom-0 bg-gray-900/80 backdrop-blur-md p-4 mt-4 rounded-t-lg border-t border-x border-violet-500/30">
            <div className="flex justify-between items-center">
                <h4 className="font-semibold text-violet-300">{selectedPaths.length} file(s) selected for deletion</h4>
                <button onClick={onClear} className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-1 px-3 rounded-md text-sm transition-colors">
                    Clear
                </button>
            </div>
             <div className="flex gap-2 mt-3">
                <button onClick={handleGenerateScript} className="flex-grow flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 text-white font-bold py-2 px-3 rounded-md text-sm transition-colors">
                    <DownloadIcon className="h-5 w-5" />
                    {scriptGenerated ? 'Script Downloaded!' : 'Generate Deletion Script'}
                </button>
            </div>
             <div className="flex items-start gap-2 text-xs text-gray-400 mt-3 p-2 bg-gray-800/50 rounded-md">
                <InfoIcon className="h-5 w-5 flex-shrink-0 text-cyan-400" />
                <p>
                    For security, this app can't delete files directly. Download the script, place it in your main music folder, review its contents, and then run it to delete the selected files.
                </p>
             </div>
        </div>
    )
}


export const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ groups, isLoading, error, analysisPerformed, selectedForDeletion, onToggleFileForDeletion, onClearSelection }) => {
  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center p-8 text-center bg-gray-800 rounded-lg h-full">
          <svg className="animate-spin h-10 w-10 text-cyan-400 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <h3 className="text-lg font-semibold">AI is Thinking...</h3>
          <p className="text-gray-400 mt-1">Analyzing your music library. This may take a moment.</p>
        </div>
      );
    }

    if (error) {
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
    
    if (groups.length === 0) {
      return <NoDuplicatesFound />;
    }

    return (
      <div className="flex flex-col gap-4">
        {groups.map((group, index) => (
          <DuplicateGroupCard 
            key={index} 
            group={group} 
            selectedFiles={selectedForDeletion}
            onToggleSelection={onToggleFileForDeletion}
          />
        ))}
      </div>
    );
  };
  
  return (
    <div className="h-full flex flex-col">
        <h2 className="text-2xl font-bold text-center mb-4 text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-violet-400">Analysis Results</h2>
        <div className="flex-grow overflow-y-auto pr-2 -mr-2">
            {renderContent()}
        </div>
        {selectedForDeletion.size > 0 && (
            <DeletionHelper selectedPaths={Array.from(selectedForDeletion)} onClear={onClearSelection} />
        )}
    </div>
  )
};