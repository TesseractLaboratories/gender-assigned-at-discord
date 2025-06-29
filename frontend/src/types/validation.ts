// Enhanced validation types for better error handling and type safety

// Specific file validation error types
export type FileValidationError = 
  | { readonly type: 'FILE_SIZE_ERROR'; readonly actualSize: number; readonly maxSize: number }
  | { readonly type: 'FILE_TYPE_ERROR'; readonly actualType: string; readonly expectedType: string }
  | { readonly type: 'FILE_EMPTY_ERROR' }
  | { readonly type: 'FILE_CORRUPTED_ERROR'; readonly details: string }
  | { readonly type: 'FILE_MISSING_ERROR' };

// Enhanced validation result with specific error types
export interface ValidationResult {
  readonly isValid: boolean;
  readonly error?: FileValidationError;
}

// Type guards for file validation errors
export function isFileSizeError(error: FileValidationError): error is Extract<FileValidationError, { type: 'FILE_SIZE_ERROR' }> {
  return error.type === 'FILE_SIZE_ERROR';
}

export function isFileTypeError(error: FileValidationError): error is Extract<FileValidationError, { type: 'FILE_TYPE_ERROR' }> {
  return error.type === 'FILE_TYPE_ERROR';
}

export function isFileEmptyError(error: FileValidationError): error is Extract<FileValidationError, { type: 'FILE_EMPTY_ERROR' }> {
  return error.type === 'FILE_EMPTY_ERROR';
}

export function isFileCorruptedError(error: FileValidationError): error is Extract<FileValidationError, { type: 'FILE_CORRUPTED_ERROR' }> {
  return error.type === 'FILE_CORRUPTED_ERROR';
}

export function isFileMissingError(error: FileValidationError): error is Extract<FileValidationError, { type: 'FILE_MISSING_ERROR' }> {
  return error.type === 'FILE_MISSING_ERROR';
}

// File validation constraints - branded types for type safety
export interface FileValidationConfig {
  readonly maxSize: number;
  readonly allowedTypes: readonly string[];
  readonly allowEmpty: boolean;
}

// Helper function to create validation error messages
export function getValidationErrorMessage(error: FileValidationError): string {
  switch (error.type) {
    case 'FILE_SIZE_ERROR':
      return `File size (${(error.actualSize / 1024 / 1024).toFixed(1)}MB) exceeds maximum allowed size (${error.maxSize / 1024 / 1024}MB)`;
    case 'FILE_TYPE_ERROR':
      return `File must be a ${error.expectedType} file, but received ${error.actualType}`;
    case 'FILE_EMPTY_ERROR':
      return 'File is empty or has no content';
    case 'FILE_CORRUPTED_ERROR':
      return `File appears to be corrupted: ${error.details}`;
    case 'FILE_MISSING_ERROR':
      return 'Please select a file';
    default:
      return 'Unknown file validation error';
  }
}

// Drag and drop event handler types for better type safety
export type FileDropHandler = (e: React.DragEvent<HTMLDivElement>) => void;
export type FileInputHandler = (e: React.ChangeEvent<HTMLInputElement>) => void;
export type FileSelectHandler = (file: File) => void;

// File upload state management types
export interface FileUploadState {
  readonly selectedFile: File | null;
  readonly dragActive: boolean;
  readonly error: FileValidationError | null;
  readonly isValid: boolean;
}

// Event handler collection for file upload components
export interface FileUploadHandlers {
  readonly onDragEnter: FileDropHandler;
  readonly onDragLeave: FileDropHandler;
  readonly onDragOver: FileDropHandler;
  readonly onDrop: FileDropHandler;
  readonly onFileInput: FileInputHandler;
  readonly onFileSelect: FileSelectHandler;
}