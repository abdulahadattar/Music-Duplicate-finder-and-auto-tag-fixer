import React from 'react';
import { MusicNoteIcon } from './icons/Icons';

export const Welcome: React.FC = () => {
  return (
    <div className="text-center p-8 border-2 border-dashed border-gray-700 rounded-lg h-full flex flex-col justify-center items-center bg-gray-800/20">
      <MusicNoteIcon className="h-16 w-16 mx-auto text-cyan-500 mb-6" />
      <h2 className="text-2xl font-bold text-gray-100 mb-2">Welcome to the Music Organizer</h2>
      <p className="text-gray-400 max-w-md">
        To get started, please select your music folder using the button above. The application will scan your files and help you find duplicates and correct missing tags.
      </p>
    </div>
  );
};
