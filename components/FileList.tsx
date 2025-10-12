import React from 'react';
import type { AudioFile } from '../types';
import { MusicNoteIcon, XCircleIcon } from './icons/Icons';

interface FileListProps {
  files: AudioFile[];
  onRemoveFile: (id: string) => void;
}

const FileListItem: React.FC<{ file: AudioFile; onRemove: (id: string) => void }> = ({ file, onRemove }) => {
  return (
    <li className="flex items-center gap-3 p-2 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition-colors">
      <MusicNoteIcon className="h-6 w-6 text-cyan-400 flex-shrink-0" />
      <div className="flex-grow overflow-hidden">
        <p className="text-sm font-semibold text-gray-200 truncate" title={file.tags?.title || file.name}>
          {file.tags?.title || file.name}
        </p>
        <p className="text-xs text-gray-400 truncate" title={file.tags?.artist || 'Unknown Artist'}>
          {file.tags?.artist || 'Unknown Artist'}
        </p>
        <p className="text-xs text-gray-500 truncate" title={file.path}>
          {file.path}
        </p>
      </div>
      <button 
        onClick={() => onRemove(file.id)} 
        className="text-gray-500 hover:text-red-400 transition-colors flex-shrink-0"
        aria-label={`Remove ${file.name}`}
      >
        <XCircleIcon className="h-6 w-6" />
      </button>
    </li>
  );
};

export const FileList: React.FC<FileListProps> = ({ files, onRemoveFile }) => {
  if (files.length === 0) {
    return (
      <div className="text-center p-4 border-2 border-dashed border-gray-700 rounded-lg text-gray-500">
        <p>Your selected audio files will be listed here.</p>
      </div>
    );
  }

  const totalSizeMB = (files.reduce((acc, file) => acc + file.size, 0) / (1024 * 1024)).toFixed(2);

  return (
    <div className="flex flex-col min-h-0 flex-grow">
       <div className="flex justify-between items-center mb-2 px-1">
            <h2 className="text-lg font-bold text-gray-300">Scanned Files</h2>
            <p className="text-sm text-gray-400">{files.length} files ({totalSizeMB} MB)</p>
       </div>
      <ul className="space-y-2 overflow-y-auto pr-2 -mr-2 flex-grow">
        {files.map(file => (
          <FileListItem key={file.id} file={file} onRemove={onRemoveFile} />
        ))}
      </ul>
    </div>
  );
};