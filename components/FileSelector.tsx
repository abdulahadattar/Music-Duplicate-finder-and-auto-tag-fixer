import React, { useRef } from 'react';
import { FolderIcon } from './icons/Icons';

interface FileSelectorProps {
  onFilesSelected: (files: File[]) => void;
  disabled: boolean;
  tagReadStatus: { loading: boolean; progress: number; total: number };
}

export const FileSelector: React.FC<FileSelectorProps> = ({ onFilesSelected, disabled, tagReadStatus }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      onFilesSelected(Array.from(event.target.files));
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  const progressPercentage = tagReadStatus.total > 0 ? (tagReadStatus.progress / tagReadStatus.total) * 100 : 0;

  return (
    <div className="flex flex-col items-center">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        // @ts-ignore
        webkitdirectory="true"
        directory="true"
        multiple
        disabled={disabled}
      />
      <button
        onClick={handleButtonClick}
        disabled={disabled}
        className="w-full flex flex-col items-center justify-center gap-2 bg-gray-700/60 hover:bg-gray-700 text-cyan-300 font-semibold py-3 px-4 rounded-lg border border-dashed border-gray-500 hover:border-cyan-400 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <div className="flex items-center gap-3">
            <FolderIcon className="h-6 w-6" />
            <span>Select Music Folder</span>
        </div>
        <span className="text-xs font-normal text-gray-400">(Subfolders will be scanned)</span>
      </button>
      <div className="w-full text-xs text-gray-500 mt-2 text-center h-10 flex flex-col justify-center items-center">
        {tagReadStatus.loading ? (
          <div className="w-full max-w-xs">
            <p className="mb-1 text-gray-400">Reading metadata ({tagReadStatus.progress}/{tagReadStatus.total})...</p>
            <div className="w-full bg-gray-600 rounded-full h-1.5">
              <div 
                className="bg-cyan-500 h-1.5 rounded-full transition-all duration-200" 
                style={{ width: `${progressPercentage}%` }}>
              </div>
            </div>
          </div>
        ) : (
          <p>Your files are processed locally and only file details are sent for analysis.</p>
        )}
      </div>
    </div>
  );
};
