import React, { useState, useRef, useCallback, useMemo } from 'react';
import { VALIDATION } from '../constants/theme';
import { FileProcessingService, type FileProcessingConfig } from '../services/fileProcessingService';

// Custom hook for native HTML5 file upload with drag/drop
export const useNativeFileUpload = (
  onFileSelect: (file: File) => void,
  accept: string = VALIDATION.ACCEPTED_FILE_TYPE,
  maxSize: number = VALIDATION.MAX_FILE_SIZE,
  processingConfig?: Partial<FileProcessingConfig>
) => {
  // State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Ref for file input
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Create file processing service with configuration
  const fileProcessingService = useMemo(() => {
    return new FileProcessingService({
      maxSize,
      accept,
      ...processingConfig
    });
  }, [maxSize, accept, processingConfig]);

  // Process selected file using the service
  const processFile = useCallback(async (file: File) => {
    setError(null);
    setSelectedFile(file);
    
    // Show processing indicator if file will be filtered
    const willFilter = fileProcessingService.wouldFilterFile(file);
    if (willFilter) {
      setIsProcessing(true);
    }
    
    try {
      const result = await fileProcessingService.processFile(file);
      
      if (willFilter) {
        setIsProcessing(false);
      }
      
      if (!result.success) {
        setError(result.error || 'File processing failed');
        setSelectedFile(null);
        return;
      }
      
      // All validations passed
      onFileSelect(result.file!);
      
    } catch (error) {
      if (willFilter) {
        setIsProcessing(false);
      }
      setError(error instanceof Error ? error.message : 'File processing failed');
      setSelectedFile(null);
    }
  }, [onFileSelect, fileProcessingService]);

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
    isProcessing,
    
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