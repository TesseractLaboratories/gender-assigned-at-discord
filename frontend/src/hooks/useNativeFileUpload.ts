import React, { useState, useRef, useCallback } from 'react';
import { VALIDATION, MESSAGES } from '../constants/theme';

// Validation result interface
interface ValidationResult {
  isValid: boolean;
  error?: string;
}

// Custom hook for native HTML5 file upload with drag/drop
export const useNativeFileUpload = (
  onFileSelect: (file: File) => void,
  accept: string = VALIDATION.ACCEPTED_FILE_TYPE,
  maxSize: number = VALIDATION.MAX_FILE_SIZE
) => {
  // State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Ref for file input
  const fileInputRef = useRef<HTMLInputElement>(null);

  // File validation function
  const validateFile = (file: File): ValidationResult => {
    // Check file size
    if (file.size > maxSize) {
      return {
        isValid: false,
        error: MESSAGES.FILE_SIZE_ERROR(file.size, maxSize)
      };
    }

    // Check file type
    if (accept && !file.name.toLowerCase().endsWith(accept.replace('.', ''))) {
      return {
        isValid: false,
        error: MESSAGES.FILE_TYPE_ERROR(accept)
      };
    }

    return { isValid: true };
  };

  // Process selected file
  const processFile = useCallback((file: File) => {
    const validation = validateFile(file);
    
    if (!validation.isValid) {
      setError(validation.error || 'File validation failed');
      setSelectedFile(null);
      return;
    }

    setError(null);
    setSelectedFile(file);
    onFileSelect(file);
  }, [onFileSelect, maxSize, accept]);

  // File input change handler
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  // Click handler to trigger file input
  const handleClick = () => {
    fileInputRef.current?.click();
  };

  // Drag and drop handlers
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      processFile(files[0]);
    }
  };

  // Reset function
  const reset = () => {
    setSelectedFile(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return {
    // File input props
    fileInputRef,
    fileInputProps: {
      type: 'file' as const,
      accept,
      onChange: handleFileChange,
      style: { display: 'none' },
      'data-testid': 'file-input'
    },
    
    // State
    selectedFile,
    dragActive,
    error,
    
    // Event handlers
    handleClick,
    handleDragEnter,
    handleDragLeave,
    handleDragOver,
    handleDrop,
    
    // Utility functions
    reset,
    
    // Configuration
    accept,
    maxSize
  };
};