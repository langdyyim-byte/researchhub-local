
import { AISuggestions } from "./types";

/**
 * Local Smart Analyzer
 * Provides summarization and tagging using client-side logic.
 * No API key or internet connection required.
 */
export const analyzeResearchLocally = (content: string, title?: string): AISuggestions => {
  // Clean content for analysis: remove image data/placeholders
  const cleanContent = content.replace(/!\[.*?\]\(.*?\)/g, ' [Image] ');

  // 1. Generate Summary (Try to find a real sentence, skip code)
  // Logic: Split into lines, find a line that has many spaces and few symbols (likely human language)
  const lines = cleanContent.split('\n').map(l => l.trim()).filter(l => l.length > 5);
  
  // Find a line that doesn't look like code (keywords or symbols)
  const codeSymbols = /[{};()$=<>]/;
  const humanLine = lines.find(line => !codeSymbols.test(line) && line.length > 20);
  
  let summary = "";
  if (humanLine) {
    summary = humanLine.substring(0, 150).trim() + (humanLine.length > 150 ? "..." : "");
  } else {
    // Fallback if it's all code
    const firstLine = lines[0] || "";
    summary = "Code reference: " + firstLine.substring(0, 80).trim() + "...";
  }

  // 2. Generate Tags (Extracting significant words)
  const commonWords = new Set(['the', 'and', 'with', 'this', 'that', 'from', 'they', 'research', 'study', 'using', 'image', 'base64', 'include', 'php', 'config']);
  
  const words = cleanContent.toLowerCase()
    .match(/\b(\w{5,20})\b/g) || []; 
    
  const uniqueWords = Array.from(new Set(words))
    .filter(word => !commonWords.has(word))
    .sort((a, b) => b.length - a.length) // Longer words are often more descriptive
    .slice(0, 4);

  const tags = uniqueWords.length > 0 ? uniqueWords : ["General", "Code"];

  return {
    summary,
    tags,
    suggestedTitle: title || (lines[0] ? lines[0].substring(0, 40) : "New Entry")
  };
};
