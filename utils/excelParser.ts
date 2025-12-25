
import * as XLSX from 'xlsx';
import { CsvRow } from '../types';

export const parseAdDataFile = async (file: File): Promise<CsvRow[]> => {
  const extension = file.name.split('.').pop()?.toLowerCase();
  
  if (extension === 'csv') {
    const text = await file.text();
    const lines = text.split(/\r?\n/);
    const rows: CsvRow[] = [];
    const startIndex = (lines[0].toLowerCase().includes('country') || lines[0].toLowerCase().includes('copy')) ? 1 : 0;

    for (let i = startIndex; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const parts = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
      if (parts.length >= 2) {
        rows.push({
          country: parts[0].replace(/^"|"$/g, '').trim(),
          copy: parts[1].replace(/^"|"$/g, '').trim()
        });
      }
    }
    return rows;
  } else if (extension === 'xlsx' || extension === 'xls') {
    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data);
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
    
    const rows: CsvRow[] = [];
    // Assume Row 0 is header [Country, Copy]
    for (let i = 1; i < jsonData.length; i++) {
      const row = jsonData[i];
      if (row && row.length >= 2) {
        rows.push({
          country: String(row[0] || '').trim(),
          copy: String(row[1] || '').trim()
        });
      }
    }
    return rows;
  }
  
  return [];
};
