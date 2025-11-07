import React, { useState, useCallback, useMemo } from 'react';
import { FileSelector } from './components/FileSelector';
import { ResultsDisplay } from './components/ResultsDisplay';
import { FileList } from './components/FileList';
import { findDuplicateSongs, findSongInfo } from './services/geminiService';
import type { DuplicateGroup, AudioFile, AudioFileTags, TaggingResult } from './types';
import { MusicNoteIcon, SparklesIcon, TagIcon } from './components/icons/Icons';
import { TaggingResultsDisplay } from './components/TaggingResultsDisplay';
import { Button } from './components/Button';
import { Welcome } from './components/Welcome';
import { Spinner } from './components/Spinner';

// Type guard for jsmediatags
declare global {
  interface Window {
    jsmediatags: any;
  }
}

const App: React.FC = () => {
  // Existing states
  const [files, setFiles] = useState<AudioFile[]>([]);
  const [duplicateGroups, setDuplicateGroups] = useState<DuplicateGroup[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [analysisPerformed, setAnalysisPerformed] = useState<boolean>(false);
  const [tagReadStatus, setTagReadStatus] = useState({ loading: false, progress: 0, total: 0 });
  const [selectedForDeletion, setSelectedForDeletion] = useState<Set<string>>(new Set());
  
  // New states for tagger
  const [activeView, setActiveView] = useState<'duplicates' | 'tagger'>('duplicates');
  const [isTagging, setIsTagging] = useState<boolean>(false);
  const [taggingError, setTaggingError] = useState<string | null>(null);
  const [taggingResults, setTaggingResults] = useState<TaggingResult[]>([]);
  const [selectedForTagging, setSelectedForTagging] = useState<Set<string>>(new Set());
  const [taggingPerformed, setTaggingPerformed] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string | null>(null);


  const readAudioTags = (file: File): Promise<AudioFileTags> => {
    return new Promise((resolve, reject) => {
      if (!window.jsmediatags) {
        resolve({});
        return;
      }
      window.jsmediatags.read(file, {
        onSuccess: (tag: any) => {
          resolve({
            title: tag.tags.title,
            artist: tag.tags.artist,
            album: tag.tags.album,
          });
        },
        onError: (error: any) => {
          console.warn(`Could not read tags for ${file.name}:`, error);
          resolve({}); // Resolve with empty tags on error to not block the process
        },
      });
    });
  };

  const handleFilesSelected = useCallback(async (selectedFiles: File[]) => {
    const filteredFiles = selectedFiles.filter(file => file.type.startsWith('audio/'));
    setTagReadStatus({ loading: true, progress: 0, total: filteredFiles.length });

    const concurrencyLimit = 5; // Process 5 files at a time
    const audioFiles: AudioFile[] = [];
    const filesQueue = [...filteredFiles];

    const worker = async () => {
      while (filesQueue.length > 0) {
        const file = filesQueue.shift(); // Get a file from the queue
        if (file) {
          try {
            const tags = await readAudioTags(file);
            audioFiles.push({
              id: crypto.randomUUID(),
              name: file.name,
              size: file.size,
              type: file.type,
              path: (file as any).webkitRelativePath || file.name,
              tags,
            });
          } catch (e) {
            console.error(`Failed to read tags for ${file.name}`, e);
          } finally {
            // Update progress regardless of success or failure to not stall the UI
            setTagReadStatus(prev => ({ ...prev, progress: prev.progress + 1 }));
          }
        }
      }
    };

    // Start N workers
    const workers = Array(concurrencyLimit).fill(null).map(worker);
    await Promise.all(workers);

    setFiles(audioFiles);
    // Reset both views
    setDuplicateGroups([]);
    setError(null);
    setAnalysisPerformed(false);
    setSelectedForDeletion(new Set());
    setTaggingResults([]);
    setTaggingError(null);
    setTaggingPerformed(false);
    setSelectedForTagging(new Set());
    setTagReadStatus({ loading: false, progress: 0, total: 0 });
  }, []);

  const handleRemoveFile = useCallback((id: string) => {
    setFiles(prevFiles => prevFiles.filter(file => file.id !== id));
  }, []);
  
  const handleToggleFileForDeletion = useCallback((filePath: string) => {
    setSelectedForDeletion(prevSet => {
        const newSet = new Set(prevSet);
        if (newSet.has(filePath)) {
            newSet.delete(filePath);
        } else {
            newSet.add(filePath);
        }
        return newSet;
    });
  }, []);

  const handleFindDuplicates = useCallback(async () => {
    if (files.length < 2) {
      setError("Please select a folder with at least two audio files to start the analysis.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setAnalysisPerformed(true);
    setDuplicateGroups([]);
    setLoadingMessage("AI is analyzing your music library for duplicates...");

    try {
      const results = await findDuplicateSongs(files);
      setDuplicateGroups(results);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "An unknown error occurred during analysis.");
    } finally {
      setIsLoading(false);
      setLoadingMessage(null);
    }
  }, [files]);
  
    // New handler for finding tags
  const handleFindTags = useCallback(async () => {
    // Heuristic to find files that likely need tagging
    const filesToTag = files.filter(f => 
        !f.tags?.title || 
        !f.tags?.artist || 
        /track\s*\d+/i.test(f.name) || 
        /unknown/i.test(f.tags?.artist || '') || 
        /untitled/i.test(f.tags?.title || '')
    );

    if (filesToTag.length === 0) {
        setTaggingError("No files with missing or generic tags were found to analyze.");
        setTaggingPerformed(true);
        setTaggingResults([]);
        return;
    }

    setIsTagging(true);
    setTaggingError(null);
    setTaggingPerformed(true);
    setTaggingResults([]);
    setLoadingMessage("AI is searching for missing song information...");

    try {
        const promises = filesToTag.map(file => 
            findSongInfo(file).then(suggestion => 
                suggestion ? { originalFile: file, suggestion } : null
            )
        );
        const results = await Promise.all(promises);
        const validResults = results.filter((r): r is TaggingResult => r !== null);
        setTaggingResults(validResults);

    } catch (err) {
        console.error(err);
        setTaggingError(err instanceof Error ? err.message : "An unknown error occurred during tag analysis.");
    } finally {
        setIsTagging(false);
        setLoadingMessage(null);
    }
  }, [files]);
  
  const handleToggleFileForTagging = useCallback((filePath: string) => {
    setSelectedForTagging(prevSet => {
        const newSet = new Set(prevSet);
        if (newSet.has(filePath)) {
            newSet.delete(filePath);
        } else {
            newSet.add(filePath);
        }
        return newSet;
    });
  }, []);
  
  const selectedTaggingResults = useMemo(() => {
    return taggingResults.filter(r => selectedForTagging.has(r.originalFile.path));
  }, [taggingResults, selectedForTagging]);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans flex flex-col items-center p-4 sm:p-6 lg:p-8" style={{ background: 'radial-gradient(circle at top, #1a202c, #111827)' }}>
      {loadingMessage && (
        <div className="fixed inset-0 bg-gray-900/80 backdrop-blur-sm flex flex-col items-center justify-center z-50">
          <Spinner size="lg" />
          <p className="text-xl text-gray-300 mt-4">{loadingMessage}</p>
        </div>
      )}
      <div className="w-full max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <div className="flex items-center justify-center gap-4 mb-4">
            <MusicNoteIcon className="h-12 w-12 text-cyan-400" />
            <div>
              <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-violet-500">
                AI Music Toolkit
              </h1>
              <p className="text-lg text-gray-400">Duplicate Finder & Tag Corrector</p>
            </div>
          </div>
          <p className="text-gray-400 mt-4 max-w-3xl mx-auto">
            Select your music folder to get started. The AI will analyze your files to find duplicates and suggest corrections for missing or inaccurate tags. All processing is done locally in your browser.
          </p>
        </header>

        <main className="flex flex-col gap-8">
          <div className="flex flex-col gap-6 bg-gray-800/50 rounded-2xl shadow-2xl shadow-cyan-500/10 ring-1 ring-white/10 p-6 backdrop-blur-sm">
            <FileSelector 
              onFilesSelected={handleFilesSelected} 
              disabled={isLoading || tagReadStatus.loading || isTagging}
              tagReadStatus={tagReadStatus}
            />
            {files.length > 0 && (
              <>
                {/* View Switcher */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-gray-900/50 rounded-lg">
                    <button
                        onClick={() => setActiveView('duplicates')}
                        className={`px-4 py-2 text-sm font-bold rounded-md transition-colors ${activeView === 'duplicates' ? 'bg-violet-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}
                    >
                        Duplicate Finder
                    </button>
                    <button
                        onClick={() => setActiveView('tagger')}
                        className={`px-4 py-2 text-sm font-bold rounded-md transition-colors ${activeView === 'tagger' ? 'bg-sky-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}
                    >
                        Tag Corrector
                    </button>
                </div>

                <div className="text-center text-xs text-gray-400 -mt-4">
                    {activeView === 'duplicates' ?
                        <p>Find and remove duplicate audio files from your library.</p> :
                        <p>Find correct tags for files with missing or generic info.</p>
                    }
                </div>

                {activeView === 'duplicates' ? (
                  <Button
                    variant="gradient"
                    color="cyan-violet"
                    onClick={handleFindDuplicates}
                    loading={isLoading}
                    disabled={files.length < 2 || tagReadStatus.loading}
                    loadingText="Analyzing..."
                    icon={<SparklesIcon className="h-5 w-5" />}
                  >
                    Find Duplicates
                  </Button>
                ) : (
                  <Button
                    variant="gradient"
                    color="teal-sky"
                    onClick={handleFindTags}
                    loading={isTagging}
                    disabled={files.length === 0 || tagReadStatus.loading}
                    loadingText="Searching..."
                    icon={<TagIcon className="h-5 w-5" />}
                  >
                    Find Missing Tags
                  </Button>
                )}
              </>
            )}
          </div>

          {files.length === 0 && !tagReadStatus.loading && (
            <Welcome />
          )}

          {files.length > 0 && (
            <div className="bg-gray-800/50 rounded-2xl shadow-2xl shadow-cyan-500/10 ring-1 ring-white/10 p-6 backdrop-blur-sm">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-1">
                  <h2 className="text-xl font-bold mb-4 text-gray-300 border-b border-gray-700 pb-2">Loaded Files ({files.length})</h2>
                  <FileList files={files} onRemoveFile={handleRemoveFile} />
                </div>
                <div className="md:col-span-2">
                  {activeView === 'duplicates' ? (
                      <ResultsDisplay
                          groups={duplicateGroups}
                          isLoading={isLoading}
                          error={error}
                          analysisPerformed={analysisPerformed}
                          selectedForDeletion={selectedForDeletion}
                          onToggleFileForDeletion={handleToggleFileForDeletion}
                          onClearSelection={() => setSelectedForDeletion(new Set())}
                      />
                  ) : (
                      <TaggingResultsDisplay
                          results={taggingResults}
                          isLoading={isTagging}
                          error={taggingError}
                          analysisPerformed={taggingPerformed}
                          selectedForTagging={selectedForTagging}
                          onToggleFileForTagging={handleToggleFileForTagging}
                          onClearSelection={() => setSelectedForTagging(new Set())}
                          selectedTaggingResults={selectedTaggingResults}
                      />
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
        
        <footer className="text-center mt-8 text-sm text-gray-500">
          <p>Powered by Google Gemini. UI crafted with React & Tailwind CSS.</p>
        </footer>
      </div>
    </div>
  );
};

export default App;
