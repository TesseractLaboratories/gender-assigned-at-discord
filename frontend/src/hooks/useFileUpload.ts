import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { VALIDATION, MESSAGES } from '../constants/theme';

// Form data interface for file upload
interface FileUploadForm {
  file: FileList;
}

// Custom hook for file upload logic
// This separates business logic from UI components (similar to service layer in Java)
export const useFileUpload = (
  onFileSelect: (file: File) => void,
  accept: string = VALIDATION.ACCEPTED_FILE_TYPE,
  maxSize: number = VALIDATION.MAX_FILE_SIZE
) => {
  // Drag and drop state
  const [dragActive, setDragActive] = useState(false);

  // React Hook Form setup
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue
  } = useForm<FileUploadForm>();

  // Watch the file input for real-time updates
  const watchedFile = watch('file');
  const selectedFile = watchedFile?.[0] || null;

  // Validation rules
  const fileValidation = {
    required: MESSAGES.FILE_REQUIRED,
    validate: {
      fileSize: (files: FileList) => {
        const file = files?.[0];
        if (!file) return true;
        if (file.size > maxSize) {
          return MESSAGES.FILE_SIZE_ERROR(file.size, maxSize);
        }
        return true;
      },
      fileType: (files: FileList) => {
        const file = files?.[0];
        if (!file) return true;
        if (accept && !file.name.toLowerCase().endsWith(accept.replace('.', ''))) {
          return MESSAGES.FILE_TYPE_ERROR(accept);
        }
        return true;
      }
    }
  };

  // Process file from drag/drop or programmatic selection
  const processFile = (file: File) => {
    const fileList = {
      0: file,
      length: 1,
      item: (index: number) => index === 0 ? file : null,
      [Symbol.iterator]: function* () { yield file; }
    } as FileList;

    setValue('file', fileList, { 
      shouldValidate: true,
      shouldDirty: true
    });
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

  // Form submission handler
  const onSubmit = (data: FileUploadForm) => {
    const file = data.file[0];
    if (file) {
      onFileSelect(file);
    }
  };

  // Auto-trigger parent callback when valid file is selected
  React.useEffect(() => {
    if (selectedFile && !errors.file) {
      onFileSelect(selectedFile);
    }
  }, [selectedFile, errors.file, onFileSelect]);

  return {
    // Form properties
    register: register('file', fileValidation),
    handleSubmit: handleSubmit(onSubmit),
    errors: errors.file,
    selectedFile,
    
    // Drag and drop state
    dragActive,
    
    // Event handlers
    handleDragEnter,
    handleDragLeave,
    handleDragOver,
    handleDrop,
    
    // Form validation info
    accept,
    maxSize
  };
};