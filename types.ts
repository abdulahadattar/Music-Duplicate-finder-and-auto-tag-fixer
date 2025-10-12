export interface AudioFileTags {
  title?: string;
  artist?: string;
  album?: string;
}

export interface AudioFile {
  id: string;
  name: string;
  size: number;
  type: string;
  path: string;
  tags?: AudioFileTags;
}

export interface DuplicateGroup {
  duplicateFiles: string[];
  confidenceScore: number;
  reasoning: string;
}

// New types for tag correction
export interface TaggingSuggestion {
  title: string;
  artist: string;
  album: string;
}

export interface TaggingResult {
  originalFile: AudioFile;
  suggestion: TaggingSuggestion;
}
