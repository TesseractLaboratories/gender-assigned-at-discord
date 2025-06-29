// CSV utility functions for converting JSON data to CSV format
// Provides network-friendly alternative to large CSV HTTP responses

import type { CsvData } from '../types/api';

// Re-export for convenience
export type { CsvData };

export interface CsvOptions {
  addBom?: boolean;
  delimiter?: string;
}

/**
 * Convert CsvData structure to CSV string format
 * Handles proper escaping of special characters for CSV compatibility
 */
export function convertCsvDataToCsv(csvData: CsvData, options: CsvOptions = {}): string {
  if (!csvData || csvData.headers.length === 0) {
    return '';
  }

  const { addBom = false, delimiter = ',' } = options;
  const lines: string[] = [];

  // Add headers
  lines.push(csvData.headers.map(header => escapeCsvValue(header, delimiter)).join(delimiter));

  // Add data rows
  for (const row of csvData.rows) {
    const escapedRow = row.map(value => escapeCsvValue(value, delimiter));
    lines.push(escapedRow.join(delimiter));
  }

  let result = lines.join('\n');

  // Add UTF-8 BOM for Excel compatibility if requested
  if (addBom) {
    result = '\uFEFF' + result;
  }

  return result;
}

/**
 * Escape a single CSV value according to RFC 4180 standards
 * - Values containing delimiter, quotes, or newlines are wrapped in quotes
 * - Quotes within values are escaped by doubling them
 */
function escapeCsvValue(value: string, delimiter: string = ','): string {
  if (value === null || value === undefined) {
    return '';
  }

  const stringValue = String(value);
  
  // Check if escaping is needed
  const needsEscaping = stringValue.includes(delimiter) || 
                       stringValue.includes('"') || 
                       stringValue.includes('\n') || 
                       stringValue.includes('\r');

  if (!needsEscaping) {
    return stringValue;
  }

  // Escape quotes by doubling them and wrap in quotes
  const escapedValue = stringValue.replace(/"/g, '""');
  return `"${escapedValue}"`;
}

/**
 * Trigger download of CSV data as a file
 * Creates a blob URL and programmatically clicks a download link
 */
export function downloadCsv(csvData: CsvData, customFilename?: string, options: CsvOptions = {}): void {
  const csvString = convertCsvDataToCsv(csvData, { addBom: true, ...options });
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  
  // Create download link
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.href = url;
  link.download = customFilename || csvData.filename;
  link.style.display = 'none';
  
  // Trigger download
  document.body.appendChild(link);
  link.click();
  
  // Cleanup
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Utility function to validate CSV data structure
 */
export function validateCsvData(csvData: CsvData): boolean {
  if (!csvData || !Array.isArray(csvData.headers) || !Array.isArray(csvData.rows)) {
    return false;
  }

  // Check that all rows have the same number of columns as headers
  const headerCount = csvData.headers.length;
  return csvData.rows.every(row => Array.isArray(row) && row.length === headerCount);
}

/**
 * Utility function to get CSV file size estimate
 * Useful for performance monitoring and user feedback
 */
export function estimateCsvSize(csvData: CsvData): number {
  if (!csvData || csvData.headers.length === 0) {
    return 0;
  }

  // Rough estimate: average character count per cell + delimiters + newlines
  const headerSize = csvData.headers.join(',').length;
  const avgRowSize = csvData.rows.length > 0 
    ? csvData.rows.reduce((sum, row) => sum + row.join(',').length, 0) / csvData.rows.length
    : 0;
  
  return headerSize + (avgRowSize * csvData.rows.length) + csvData.rows.length; // +1 for each newline
}