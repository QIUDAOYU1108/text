
import { CsvRow } from "../types";

export const parseCsv = (csvText: string): CsvRow[] => {
  const lines = csvText.split(/\r?\n/);
  const rows: CsvRow[] = [];
  
  // Basic CSV parser (assuming first row is header: Country, Copy)
  // Skipping index 0 if it's a header, but trying to be robust
  const startIndex = (lines[0].toLowerCase().includes('country') || lines[0].toLowerCase().includes('copy')) ? 1 : 0;

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Split by comma, but handle quoted strings if needed
    // Simple split for now
    const parts = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
    
    if (parts.length >= 2) {
      rows.push({
        country: parts[0].replace(/^"|"$/g, '').trim(),
        copy: parts[1].replace(/^"|"$/g, '').trim()
      });
    }
  }
  
  return rows;
};
