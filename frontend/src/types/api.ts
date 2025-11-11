// API-related type definitions
// Centralizes all interfaces for backend communication

// Enhanced error types for better error handling
export interface ApiError {
  readonly type: 'VALIDATION_ERROR' | 'NETWORK_ERROR' | 'SERVER_ERROR' | 'FILE_ERROR' | 'PROCESSING_ERROR';
  readonly code: number;
  readonly message: string;
  readonly details?: Record<string, unknown>;
}

// Discriminated union for API responses - provides better type safety
export type ApiResponse<T> = 
  | { readonly success: true; readonly body: T; readonly error?: never }
  | { readonly success: false; readonly body?: never; readonly error: ApiError };

// Legacy interface for backward compatibility during migration
export interface LegacyApiResponse<T = unknown> {
  success: boolean;
  body?: T;
  code: number;
  messages?: string[];
}

// Type guard for successful API responses
export function isSuccessResponse<T>(response: ApiResponse<T>): response is Extract<ApiResponse<T>, { success: true }> {
  return response.success === true;
}

// Type guard for error responses
export function isErrorResponse<T>(response: ApiResponse<T>): response is Extract<ApiResponse<T>, { success: false }> {
  return response.success === false;
}

// Group detection response data
export interface GroupInfo {
  availableGroups: string[];
  totalRecords: number;
}

// CSV data structure for JSON API response (matches backend CsvData)
export interface CsvData {
  readonly headers: readonly string[];
  readonly rows: readonly (readonly string[])[];
  readonly filename: string;
  readonly totalRecords: number;
}

// Branded type for validated CSV data - ensures data integrity
export type ValidatedCsvData = CsvData & { readonly __validated: true };

// Type guard for CSV data validation
export function validateCsvData(csvData: unknown): csvData is ValidatedCsvData {
  if (!csvData || typeof csvData !== 'object') return false;
  
  const data = csvData as Record<string, unknown>;
  
  if (!Array.isArray(data.headers) || !Array.isArray(data.rows)) return false;
  
  return typeof data.filename === 'string' &&
         typeof data.totalRecords === 'number' &&
         data.headers.every((header: unknown) => typeof header === 'string') &&
         data.rows.every((row: unknown) => 
           Array.isArray(row) && 
           row.length === (data.headers as unknown[]).length &&
           row.every((cell: unknown) => typeof cell === 'string')
         );
}

// Helper function to create validated CSV data
export function createValidatedCsvData(csvData: CsvData): ValidatedCsvData {
  if (!validateCsvData(csvData)) {
    throw new Error('Invalid CSV data structure');
  }
  return csvData as ValidatedCsvData;
}

// Application state types
export const AppState = {
  FILE_UPLOAD: 'FILE_UPLOAD',
  GROUP_SELECTION: 'GROUP_SELECTION',
  PROCESSING: 'PROCESSING',
  COMPLETE: 'COMPLETE'
} as const;

export type AppState = typeof AppState[keyof typeof AppState];