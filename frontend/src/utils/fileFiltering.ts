/**
 * File filtering utilities for processing large Discord prediction data files.
 * Provides streaming-based filtering to handle files that exceed memory limits.
 */

export interface FilteringResult {
  success: boolean;
  filteredFile?: File;
  error?: string;
  originalSize: number;
  filteredSize: number;
}

// Threshold for when to apply streaming filter (1% of max file size)
// This catches raw files that are large but still under the upload limit
export function getLargeFileThreshold(maxFileSize: number): number {
  return Math.floor(maxFileSize * 0.01);
}

/**
 * Filters a large file by streaming through it line-by-line and keeping only
 * lines that contain 'predicted_'. This avoids loading the entire file into memory.
 * Includes early exit if filtered output exceeds maximum file size.
 * 
 * @param file The original file to filter
 * @param maxFileSize Maximum allowed file size for early exit check
 * @returns Promise<FilteringResult> with the filtered file or error information
 */
export async function filterLargeFile(file: File, maxFileSize: number): Promise<FilteringResult> {
  const originalSize = file.size;
  
  // Check if browser supports File Stream API
  if (!file.stream) {
    return {
      success: false,
      error: `File too large (${(originalSize / 1024 / 1024).toFixed(1)}MB). Please pre-filter with: grep 'predicted_' ${file.name} > filtered.json`,
      originalSize,
      filteredSize: 0
    };
  }

  try {
    const stream = file.stream();
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    
    let buffer = '';
    const filteredLines: string[] = [];
    let currentFilteredSize = 0;
    
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        
        // Process complete lines
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep incomplete line in buffer
        
        for (const line of lines) {
          if (line.includes('predicted_')) {
            filteredLines.push(line);
            currentFilteredSize += line.length + 1; // +1 for newline
            
            // Early exit if filtered output exceeds max file size
            if (currentFilteredSize > maxFileSize) {
              return {
                success: false,
                error: `Filtered file would exceed maximum size (${(maxFileSize / 1024 / 1024).toFixed(1)}MB). Please pre-filter with: grep 'predicted_' ${file.name} > filtered.json`,
                originalSize,
                filteredSize: currentFilteredSize
              };
            }
          }
        }
      }
      
      // Process final line
      if (buffer && buffer.includes('predicted_')) {
        filteredLines.push(buffer);
        currentFilteredSize += buffer.length;
        
        // Final check on last line
        if (currentFilteredSize > maxFileSize) {
          return {
            success: false,
            error: `Filtered file would exceed maximum size (${(maxFileSize / 1024 / 1024).toFixed(1)}MB). Please pre-filter with: grep 'predicted_' ${file.name} > filtered.json`,
            originalSize,
            filteredSize: currentFilteredSize
          };
        }
      }
      
    } finally {
      reader.releaseLock();
    }
    
    // Create filtered file blob
    const filteredContent = filteredLines.join('\n');
    const filteredBlob = new Blob([filteredContent], { type: 'application/json' });
    const filteredSize = filteredBlob.size;
    
    // Create new File object with original name but filtered content
    const filteredFile = new File([filteredBlob], file.name, { type: file.type });
    
    return {
      success: true,
      filteredFile,
      originalSize,
      filteredSize
    };
    
  } catch (error) {
    return {
      success: false,
      error: `Failed to filter file: ${error instanceof Error ? error.message : 'Unknown error'}`,
      originalSize,
      filteredSize: 0
    };
  }
}

/**
 * Determines if a file should be filtered based on its size.
 * 
 * @param file The file to check
 * @param maxFileSize Maximum file size to calculate threshold from
 * @returns true if the file exceeds 1% of the maximum file size
 */
export function shouldFilterFile(file: File, maxFileSize: number): boolean {
  return file.size > getLargeFileThreshold(maxFileSize);
}

/**
 * Main entry point for file processing. Automatically determines whether
 * to apply filtering based on file size.
 * 
 * @param file The file to process
 * @param maxFileSize Maximum allowed file size
 * @returns Promise<File> - either the original file or filtered version
 */
export async function processFileForUpload(file: File, maxFileSize: number): Promise<File> {
  if (!shouldFilterFile(file, maxFileSize)) {
    return file;
  }
  
  const result = await filterLargeFile(file, maxFileSize);
  
  if (!result.success) {
    throw new Error(result.error || 'File filtering failed');
  }
  
  return result.filteredFile!;
}