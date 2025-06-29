// API-related type definitions
// Centralizes all interfaces for backend communication

// Generic API response wrapper - matches backend ApiResponseWrapper<T>
export interface ApiResponse<T = unknown> {
  success: boolean;
  body?: T;
  code: number;
  messages?: string[];
}

// Group detection response data
export interface GroupInfo {
  availableGroups: string[];
  totalRecords: number;
}

// CSV data structure for JSON API response (matches backend CsvData)
export interface CsvData {
  headers: string[];
  rows: string[][];
  filename: string;
  totalRecords: number;
}

// Application state types
export const AppState = {
  FILE_UPLOAD: 'FILE_UPLOAD',
  GROUP_SELECTION: 'GROUP_SELECTION',
  PROCESSING: 'PROCESSING',
  COMPLETE: 'COMPLETE'
} as const;

export type AppState = typeof AppState[keyof typeof AppState];