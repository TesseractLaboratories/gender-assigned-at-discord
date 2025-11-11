// App constants - migrated to use centralized design system
// This file maintains backward compatibility while using the new design system

import { DESIGN_SYSTEM } from './designSystem';

export const THEME = {
  // Brand colors - these define our visual identity
  COLORS: {
    // Primary brand colors - complementing Tesseract Labs logo
    BRAND_NAVY: DESIGN_SYSTEM.colors.brand.navy,
    PRIMARY_DARK: DESIGN_SYSTEM.colors.brand.primary,
    PRIMARY_MEDIUM: DESIGN_SYSTEM.colors.brand.primaryMedium,
    PRIMARY_LIGHT: DESIGN_SYSTEM.colors.brand.primaryLight,
    // Semantic colors
    SUCCESS: DESIGN_SYSTEM.colors.semantic.success,
    ERROR: DESIGN_SYSTEM.colors.semantic.error,
    WHITE: DESIGN_SYSTEM.colors.semantic.white,
    MEDIUM_GRAY: DESIGN_SYSTEM.colors.semantic.mediumGray,
    DARK_GRAY: DESIGN_SYSTEM.colors.semantic.darkGray,
    // Error alert styling
    ERROR_BG: DESIGN_SYSTEM.colors.alert.errorBg,
    ERROR_BORDER: DESIGN_SYSTEM.colors.alert.errorBorder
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