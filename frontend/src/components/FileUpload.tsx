import React from 'react';
import { useNativeFileUpload } from '../hooks/useNativeFileUpload';
import { THEME, VALIDATION, MESSAGES } from '../constants/theme';

// Props interface - similar to constructor parameters in Java
// This defines what data this component expects from its parent
interface FileUploadProps {
  onFileSelect: (file: File) => void;
  accept?: string;
  maxSize?: number;
  disabled?: boolean;
}

// React component - simplified using native HTML5 validation
// No external dependencies, uses browser's built-in file handling
export const FileUpload: React.FC<FileUploadProps> = ({
  onFileSelect,
  accept = '.json',
  maxSize = VALIDATION.MAX_FILE_SIZE,
  disabled = false
}) => {
  // Use native file upload hook for all logic
  const {
    fileInputRef,
    fileInputProps,
    selectedFile,
    dragActive,
    error,
    isProcessing,
    handleClick,
    handleDragEnter,
    handleDragLeave,
    handleDragOver,
    handleDrop
  } = useNativeFileUpload(onFileSelect, accept, maxSize);

  // JSX - similar to HTML but with JavaScript expressions
  // The return statement defines what this component renders
  return (
    <div className="file-upload">
      {/* Hidden file input with native HTML5 validation */}
      <input
        {...fileInputProps}
        ref={fileInputRef}
        disabled={disabled}
        aria-label="Upload Discord prediction data file"
        aria-describedby="file-upload-description"
      />
      
      {/* Drag and drop area */}
      <div
        className={`upload-area ${dragActive ? 'drag-active' : ''} ${disabled ? 'disabled' : ''}`}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={handleClick}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label="Click to select file or drag and drop file here"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleClick();
          }
        }}
        style={{
          border: `2px dashed ${THEME.COLORS.PRIMARY_LIGHT}`,
          borderRadius: '8px',
          padding: '40px',
          textAlign: 'center',
          cursor: disabled ? 'not-allowed' : 'pointer',
          backgroundColor: dragActive ? THEME.COLORS.PRIMARY_MEDIUM : THEME.COLORS.PRIMARY_DARK,
          transition: 'all 0.3s ease'
        }}
      >
        <div>
          {isProcessing ? (
            <div>
              <p style={{ color: THEME.COLORS.WHITE, fontWeight: 'bold' }}>
                ⏳ Processing large file...
              </p>
              <p style={{ color: THEME.COLORS.MEDIUM_GRAY, fontSize: '14px' }}>
                Filtering data for upload
              </p>
            </div>
          ) : selectedFile ? (
            <div>
              <p style={{ color: THEME.COLORS.SUCCESS, fontWeight: 'bold' }}>
                ✓ {selectedFile.name}
              </p>
              <p style={{ color: THEME.COLORS.DARK_GRAY, fontSize: '14px' }}>
                Size: {(selectedFile.size / 1024 / 1024).toFixed(1)}MB
              </p>
            </div>
          ) : (
            <div>
              <p style={{ fontSize: '18px', marginBottom: '10px', color: THEME.COLORS.WHITE, fontWeight: '500' }}>
                {MESSAGES.FILE_DROP_INSTRUCTION}
              </p>
              <p id="file-upload-description" style={{ color: THEME.COLORS.MEDIUM_GRAY, fontSize: '14px' }}>
                {MESSAGES.FILE_SIZE_INFO(maxSize)}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Error message from native validation */}
      {error && (
        <div style={{ 
          color: THEME.COLORS.ERROR,
          marginTop: '10px',
          padding: '10px',
          backgroundColor: THEME.COLORS.ERROR_BG,
          border: `1px solid ${THEME.COLORS.ERROR_BORDER}`,
          borderRadius: '4px'
        }}>
          {error}
        </div>
      )}
    </div>
  );
};