// App constants - similar to AnalyticsConstants in Java
// Focuses on semantic values that are reused or have business meaning

export const THEME = {
  // Brand colors - these define our visual identity
  COLORS: {
    // Primary brand colors - complementing Tesseract Labs logo
    BRAND_NAVY: '#000050',        // Tesseract logo blue - deep navy accent
    PRIMARY_DARK: '#2c3e50',      // Dark blue-gray for backgrounds
    PRIMARY_MEDIUM: '#34495e',    // Medium blue-gray for interactive elements
    PRIMARY_LIGHT: '#7f8c8d',     // Light blue-gray for borders and subtle text
    // Semantic colors
    SUCCESS: '#28a745',
    ERROR: '#dc3545',
    WHITE: '#ffffff',
    MEDIUM_GRAY: '#bdc3c7',
    DARK_GRAY: '#666666',
    // Error alert styling
    ERROR_BG: '#f8d7da',
    ERROR_BORDER: '#f5c6cb'
  }
} as const;

export const VALIDATION = {
  // Business constraints
  MAX_FILE_SIZE: 100 * 1024 * 1024, // 100MB
  ACCEPTED_FILE_TYPE: '.json'
} as const;

export const MESSAGES = {
  // User-facing text that might need translation or modification
  FILE_REQUIRED: 'Please select a file',
  FILE_DROP_INSTRUCTION: '📁 Drop your JSON file here or click to browse',
  FILE_SIZE_INFO: (maxSize: number) => `Maximum file size: ${maxSize / 1024 / 1024}MB`,
  FILE_SIZE_ERROR: (actualSize: number, maxSize: number) => 
    `File size (${(actualSize / 1024 / 1024).toFixed(1)}MB) exceeds maximum allowed size (${maxSize / 1024 / 1024}MB)`,
  FILE_TYPE_ERROR: (accept: string) => `File must be a ${accept} file`,
  
  // Processing states
  PROCESSING: 'Processing...',
  PLEASE_WAIT: '⏳ Please wait...',
  ANALYSIS_COMPLETE: 'Analysis Complete!',
  
  // Error messages
  PROCESSING_ERROR: 'Failed to process file. Please check your connection and try again.',
  ANALYSIS_ERROR: 'Failed to analyze predictions. Please try again.'
} as const;