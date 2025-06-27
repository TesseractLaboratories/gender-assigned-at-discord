import React, { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';

// Props interface - similar to constructor parameters in Java
// This defines what data this component expects from its parent
interface FileUploadProps {
  onFileSelect: (file: File) => void;
  accept?: string;
  maxSize?: number;
  disabled?: boolean;
}

// Form data interface - like a DTO in Java
interface FileUploadForm {
  file: FileList;
}

// React component - similar to a Java class that renders UI
// The 'export' makes it available for import, like 'public' in Java
export const FileUpload: React.FC<FileUploadProps> = ({
  onFileSelect,
  accept = '.json',
  maxSize = 100 * 1024 * 1024, // 100MB default
  disabled = false
}) => {
  // React Hook Form - similar to Spring's @Valid with custom validators
  // This replaces manual state management with declarative validation
  const {
    register,        // Connects input to form - like @FormParam in JAX-RS
    handleSubmit,    // Form submission handler with automatic validation
    formState: { errors }, // Validation errors - like BindingResult in Spring
    watch,           // Observer pattern for real-time value watching
    setValue,        // Programmatically set form values
    clearErrors      // Clear validation errors
  } = useForm<FileUploadForm>();

  // Watch the file input to get real-time updates - like an observer pattern
  const watchedFile = watch('file');
  const selectedFile = watchedFile?.[0] || null;

  // Drag and drop state - still need manual state for UI feedback
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Validation rules - similar to Bean Validation annotations in Java
  const fileValidation = {
    required: 'Please select a file',
    validate: {
      fileSize: (files: FileList) => {
        const file = files?.[0];
        if (!file) return true;
        if (file.size > maxSize) {
          return `File size (${(file.size / 1024 / 1024).toFixed(1)}MB) exceeds maximum allowed size (${maxSize / 1024 / 1024}MB)`;
        }
        return true;
      },
      fileType: (files: FileList) => {
        const file = files?.[0];
        if (!file) return true;
        if (accept && !file.name.toLowerCase().endsWith(accept.replace('.', ''))) {
          return `File must be a ${accept} file`;
        }
        return true;
      }
    }
  };

  // Form submission handler - called when validation passes
  const onSubmit = (data: FileUploadForm) => {
    const file = data.file[0];
    if (file) {
      onFileSelect(file); // Call parent component's callback
    }
  };

  // Watch for file changes and automatically call parent when valid file is selected
  React.useEffect(() => {
    if (selectedFile && !errors.file) {
      onFileSelect(selectedFile);
    }
  }, [selectedFile, errors.file, onFileSelect]);

  // Process file from drag/drop - triggers form validation
  const processFile = (file: File) => {
    // Create a FileList-like object for React Hook Form
    const fileList = {
      0: file,
      length: 1,
      item: (index: number) => index === 0 ? file : null,
      [Symbol.iterator]: function* () { yield file; }
    } as FileList;

    setValue('file', fileList, { 
      shouldValidate: true,  // Trigger validation immediately
      shouldDirty: true      // Mark field as touched
    });
    
    // Parent callback will be triggered automatically by useEffect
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

  // Click handler to trigger file input
  const handleClick = () => {
    fileInputRef.current?.click();
  };

  // JSX - similar to HTML but with JavaScript expressions
  // The return statement defines what this component renders
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="file-upload">
      {/* Hidden file input with React Hook Form registration */}
      <input
        {...register('file', fileValidation)}
        ref={(e) => {
          register('file').ref(e);
          fileInputRef.current = e;
        }}
        type="file"
        accept={accept}
        style={{ display: 'none' }}
        disabled={disabled}
      />
      
      {/* Drag and drop area */}
      <div
        className={`upload-area ${dragActive ? 'drag-active' : ''} ${disabled ? 'disabled' : ''}`}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={handleClick}
        style={{
          border: '2px dashed #7f8c8d',
          borderRadius: '8px',
          padding: '40px',
          textAlign: 'center',
          cursor: disabled ? 'not-allowed' : 'pointer',
          backgroundColor: dragActive ? '#34495e' : '#2c3e50',
          transition: 'all 0.3s ease'
        }}
      >
        <div>
          {selectedFile ? (
            <div>
              <p style={{ color: '#28a745', fontWeight: 'bold' }}>
                ✓ {selectedFile.name}
              </p>
              <p style={{ color: '#666', fontSize: '14px' }}>
                Size: {(selectedFile.size / 1024 / 1024).toFixed(1)}MB
              </p>
            </div>
          ) : (
            <div>
              <p style={{ fontSize: '18px', marginBottom: '10px', color: '#ffffff', fontWeight: '500' }}>
                📁 Drop your JSON file here or click to browse
              </p>
              <p style={{ color: '#bdc3c7', fontSize: '14px' }}>
                Maximum file size: {maxSize / 1024 / 1024}MB
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Error message from React Hook Form */}
      {errors.file && (
        <div style={{ 
          color: '#dc3545', 
          marginTop: '10px', 
          padding: '10px',
          backgroundColor: '#f8d7da',
          border: '1px solid #f5c6cb',
          borderRadius: '4px'
        }}>
          {errors.file.message}
        </div>
      )}
    </form>
  );
};