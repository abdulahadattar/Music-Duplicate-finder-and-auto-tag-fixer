import { GoogleGenAI, Type } from "@google/genai";
import type { AudioFile, DuplicateGroup, TaggingSuggestion } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const responseSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      duplicateFiles: {
        type: Type.ARRAY,
        description: 'An array of file paths that are considered duplicates of each other.',
        items: {
          type: Type.STRING,
        },
      },
      confidenceScore: {
        type: Type.INTEGER,
        description: 'A score from 0 to 100 indicating the confidence that these files are duplicates.',
      },
      reasoning: {
        type: Type.STRING,
        description: 'A brief explanation for why these files are considered duplicates, mentioning patterns in the filenames, tags, artist, or title.',
      },
    },
    required: ["duplicateFiles", "confidenceScore", "reasoning"],
    propertyOrdering: ["duplicateFiles", "confidenceScore", "reasoning"],
  },
};

function groupFilesBySize(files: AudioFile[], tolerance: number = 0.05): AudioFile[][] {
    const sortedFiles = [...files].sort((a, b) => a.size - b.size);
    const groups: AudioFile[][] = [];
    if (sortedFiles.length === 0) return groups;

    let currentGroup = [sortedFiles[0]];
    for (let i = 1; i < sortedFiles.length; i++) {
        const currentFile = sortedFiles[i];
        const groupAverageSize = currentGroup.reduce((sum, f) => sum + f.size, 0) / currentGroup.length;
        if (Math.abs(currentFile.size - groupAverageSize) / groupAverageSize <= tolerance) {
            currentGroup.push(currentFile);
        } else {
            groups.push(currentGroup);
            currentGroup = [currentFile];
        }
    }
    groups.push(currentGroup);

    return groups.filter(group => group.length > 1);
}

export const findSongInfo = async (file: AudioFile): Promise<TaggingSuggestion | null> => {
  const { path, tags } = file;
  const existingInfo = `Current Title: ${tags?.title || 'N/A'}, Current Artist: ${tags?.artist || 'N/A'}`;

  const prompt = `
    You are an expert music archivist. Your task is to identify a song and provide its correct metadata.
    Use Google Search to find the information.

    **File Information:**
    - File Path: "${path}"
    - Existing Metadata: ${existingInfo}

    **Instructions:**
    1.  Analyze the file path and any existing metadata to identify the song.
    2.  Perform a search to find the correct, official Title, Artist, and Album for this song.
    3.  Provide your answer ONLY in a single, clean JSON object format. Do not add any extra text, explanation, or markdown formatting before or after the JSON object.
    4.  The JSON object must have three keys: "title", "artist", and "album".
    5.  If you are not highly confident or cannot find the song, return an empty JSON object: {}.

    **Example Response:**
    {
      "title": "Bohemian Rhapsody",
      "artist": "Queen",
      "album": "A Night at the Opera"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        temperature: 0.1,
      },
    });

    const text = response.text.trim();
    const jsonMatch = text.match(/{[\s\S]*}/); // Find the first occurrence of a JSON object
    if (!jsonMatch) {
      console.warn("Could not find JSON in Gemini response for", path, "Response was:", text);
      return null;
    }

    const jsonString = jsonMatch[0];
    const result = JSON.parse(jsonString);

    if (result.title && result.artist) { // Album is nice but not strictly necessary for a good result
      return {
          title: result.title,
          artist: result.artist,
          album: result.album || "Unknown Album"
      } as TaggingSuggestion;
    }

    return null;
  } catch (error) {
    console.error(`Error finding song info for ${path}:`, error);
    return null;
  }
};

export const findDuplicateSongs = async (files: AudioFile[]): Promise<DuplicateGroup[]> => {
  if (!files || files.length < 2) {
    return [];
  }

  const sizeGroups = groupFilesBySize(files);

  if (sizeGroups.length === 0) {
      return [];
  }

  const apiPromises = sizeGroups.map(group => {
    const fileDetails = group.map(f =>
      `Path: ${f.path} | Size: ${f.size} bytes | Title: ${f.tags?.title || 'N/A'} | Artist: ${f.tags?.artist || 'N/A'}`
    ).join('\n');

    const prompt = `
      You are a meticulous and cautious digital music librarian. Your primary goal is accuracy. It is better to miss a potential duplicate than to incorrectly flag two different songs as duplicates.

      Your task is to identify duplicate audio files from the following list. These files have already been pre-filtered and are very close in file size, which is a strong indicator of duplication.
      Each line contains a file's path, size, and metadata tags (Title, Artist).

      **Analysis Rules & Guardrails:**
      1.  **Exact Duplicates:** Files with identical Artist, Title, and similar filenames (differing only by track numbers or minor text) are strong candidates for duplicates.
      2.  **Version Control:** Be extremely careful with song versions. A 'live' version is NOT a duplicate of a 'studio' version. An 'acoustic' or 'remix' version is NOT a duplicate of the original. Only group them if the file name difference is negligible and tags are identical.
      3.  **High Confidence Only:** Only generate a group if you are highly confident. If in doubt, do not group them.
      4.  **Reasoning is Key:** In your reasoning, be specific. For example: "Matching artist and title, filenames differ only by leading track numbers '01' and '02'." or "Identical metadata, filenames are near-identical."

      **File Details to Analyze:**
      ${fileDetails}

      Based on these strict rules, identify groups of duplicate files.
      For each group, provide a confidence score (0-100) and your specific reasoning.
      Only return groups with 2 or more files. If no duplicates are found according to these rules, return an empty array.
      Strictly adhere to the JSON output format.
    `;

    return ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.0, // Set to 0.0 for more deterministic and rule-following behavior
      },
    }).then(response => {
      const jsonText = response.text.trim();
      if (jsonText) {
        try {
            const result = JSON.parse(jsonText) as DuplicateGroup[];
            // Additional client-side filtering for safety
            return result.filter(g => Array.isArray(g.duplicateFiles) && g.duplicateFiles.length > 1 && g.confidenceScore > 50);
        } catch (e) {
            console.error("Failed to parse JSON response from Gemini:", jsonText);
            return [];
        }
      }
      return [];
    }).catch(error => {
      console.error("Error processing a file group with Gemini:", error);
      return []; // Return an empty array on error to not break Promise.all
    });
  });

  const allGroupArrays = await Promise.all(apiPromises);

  const allDuplicateGroups = allGroupArrays.flat();

  return allDuplicateGroups.sort((a, b) => b.confidenceScore - a.confidenceScore);
};
