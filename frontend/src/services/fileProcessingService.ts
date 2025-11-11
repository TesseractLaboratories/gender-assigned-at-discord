/**
 * File processing service that handles validation, filtering, and size checking
 * with configurable limits for testing flexibility.
 */

import { processFileForUpload, shouldFilterFile, getLargeFileThreshold } from '../utils/fileFiltering';
import { MESSAGES } from '../constants/theme';

export interface FileProcessingConfig {
  maxSize: number;           // Maximum size for upload (e.g., 100MB)
  absoluteMaxSize?: number;  // Maximum size before filtering (e.g., 10GB), defaults to 100x maxSize
  accept?: string;           // Accepted file types
}

export interface FileProcessingResult {
  success: boolean;
  file?: File;
  error?: string;
  wasFiltered: boolean;
  originalSize: number;
  finalSize: number;
}

export class FileProcessingService {
  private config: Required<FileProcessingConfig>;

  constructor(config: FileProcessingConfig) {
    this.config = {
      maxSize: config.maxSize,
      absoluteMaxSize: config.absoluteMaxSize ?? config.maxSize * 100,
      accept: config.accept ?? '.json'
    };
  }

  /**
   * Validates file type and absolute size limits before any processing
   */
  private validateFile(file: File): { isValid: boolean; error?: string } {
    // Check absolute maximum file size (prevents processing truly massive files)
    if (file.size > this.config.absoluteMaxSize) {
      return {
        isValid: false,
        error: `File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Maximum allowed for processing is ${(this.config.absoluteMaxSize / 1024 / 1024).toFixed(0)}MB. Please pre-filter with: grep 'predicted_' ${file.name} > filtered.json`
      };
    }

    // Check file type
    if (this.config.accept && !file.name.toLowerCase().endsWith(this.config.accept.replace('.', ''))) {
      return {
        isValid: false,
        error: MESSAGES.FILE_TYPE_ERROR(this.config.accept)
      };
    }

    return { isValid: true };
  }

  /**
   * Main processing method that handles the full validation and filtering pipeline
   */
  async processFile(file: File): Promise<FileProcessingResult> {
    const originalSize = file.size;

    // First validate file type and absolute size limit
    const validation = this.validateFile(file);
    if (!validation.isValid) {
      return {
        success: false,
        error: validation.error,
        wasFiltered: false,
        originalSize,
        finalSize: 0
      };
    }

    let finalFile = file;
    let wasFiltered = false;

    // Check if file needs filtering (happens before size validation)
    if (shouldFilterFile(file, this.config.maxSize)) {
      try {
        finalFile = await processFileForUpload(file, this.config.maxSize);
        wasFiltered = true;
      } catch (error) {
        return {
          success: false,
          error: error instanceof Error ? error.message : 'File processing failed',
          wasFiltered: false,
          originalSize,
          finalSize: 0
        };
      }
    }

    // Now validate the final file size (after filtering if applicable)
    if (finalFile.size > this.config.maxSize) {
      return {
        success: false,
        error: MESSAGES.FILE_SIZE_ERROR(finalFile.size, this.config.maxSize),
        wasFiltered,
        originalSize,
        finalSize: finalFile.size
      };
    }

    // All validations passed
    return {
      success: true,
      file: finalFile,
      wasFiltered,
      originalSize,
      finalSize: finalFile.size
    };
  }

  /**
   * Check if a file would trigger filtering based on current config
   */
  wouldFilterFile(file: File): boolean {
    return shouldFilterFile(file, this.config.maxSize);
  }

  /**
   * Get the filtering threshold for the current config
   */
  getFilteringThreshold(): number {
    return getLargeFileThreshold(this.config.maxSize);
  }

  /**
   * Get current configuration
   */
  getConfig(): Required<FileProcessingConfig> {
    return { ...this.config };
  }

  /**
   * Create a service instance with test-friendly small limits
   */
  static createForTesting(overrides: Partial<FileProcessingConfig> = {}): FileProcessingService {
    return new FileProcessingService({
      maxSize: 1024,        // 1KB for testing
      absoluteMaxSize: 10240, // 10KB for testing
      accept: '.json',
      ...overrides
    });
  }
}