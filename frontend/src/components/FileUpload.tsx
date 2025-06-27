import React, { useState, useRef } from 'react';

// Props interface - similar to constructor parameters in Java
// This defines what data this component expects from its parent
interface FileUploadProps {
  onFileSelect: (file: File) => void;
  accept?: string;
  maxSize?: number;
  disabled?: boolean;
}

// React component - similar to a Java class that renders UI
// The 'export' makes it available for import, like 'public' in Java
export const FileUpload: React.FC<FileUploadProps> = ({
  onFileSelect,
  accept = '.json',
  maxSize = 100 * 1024 * 1024, // 100MB default
  disabled = false
}) => {
  // useState is React's way of managing component state
  // Similar to private fields in Java, but with special update rules
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string>('');

  // useRef creates a reference to DOM element - like getting element by ID
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Validation function - similar to a private method in Java
  const validateFile = (file: File): string | null => {
    if (file.size > maxSize) {
      return `File size (${(file.size / 1024 / 1024).toFixed(1)}MB) exceeds maximum allowed size (${maxSize / 1024 / 1024}MB)`;
    }
    
    if (accept && !file.name.toLowerCase().endsWith(accept.replace('.', ''))) {
      return `File must be a ${accept} file`;
    }
    
    return null;
  };

  // Event handler - similar to ActionListener in Java Swing
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  // Process selected file
  const processFile = (file: File) => {
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      setSelectedFile(null);
      return;
    }

    setError('');
    setSelectedFile(file);
    onFileSelect(file); // Call parent component's callback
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
    <div className="file-upload">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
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
          border: '2px dashed #ccc',
          borderRadius: '8px',
          padding: '40px',
          textAlign: 'center',
          cursor: disabled ? 'not-allowed' : 'pointer',
          backgroundColor: dragActive ? '#f0f8ff' : '#fafafa',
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
              <p style={{ fontSize: '18px', marginBottom: '10px' }}>
                📁 Drop your JSON file here or click to browse
              </p>
              <p style={{ color: '#666', fontSize: '14px' }}>
                Maximum file size: {maxSize / 1024 / 1024}MB
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div style={{ 
          color: '#dc3545', 
          marginTop: '10px', 
          padding: '10px',
          backgroundColor: '#f8d7da',
          border: '1px solid #f5c6cb',
          borderRadius: '4px'
        }}>
          {error}
        </div>
      )}
    </div>
  );
};