import React, { useRef } from 'react';
import { useFileUpload } from '../hooks/useFileUpload';
import { THEME, VALIDATION, MESSAGES } from '../constants/theme';

// Props interface - similar to constructor parameters in Java
// This defines what data this component expects from its parent
interface FileUploadProps {
  onFileSelect: (file: File) => void;
  accept?: string;
  maxSize?: number;
  disabled?: boolean;
}

// React component - now simplified using custom hook
// The business logic has been extracted to useFileUpload hook (service layer pattern)
export const FileUpload: React.FC<FileUploadProps> = ({
  onFileSelect,
  accept = '.json',
  maxSize = VALIDATION.MAX_FILE_SIZE,
  disabled = false
}) => {
  // Use custom hook for all file upload logic
  const {
    register,
    handleSubmit,
    errors,
    selectedFile,
    dragActive,
    handleDragEnter,
    handleDragLeave,
    handleDragOver,
    handleDrop
  } = useFileUpload(onFileSelect, accept, maxSize);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Click handler to trigger file input
  const handleClick = () => {
    fileInputRef.current?.click();
  };

  // JSX - similar to HTML but with JavaScript expressions
  // The return statement defines what this component renders
  return (
    <form onSubmit={handleSubmit} className="file-upload">
      {/* Hidden file input with React Hook Form registration */}
      <input
        {...register}
        ref={(e) => {
          register.ref(e);
          fileInputRef.current = e;
        }}
        type="file"
        accept={accept}
        style={{ display: 'none' }}
        disabled={disabled}
        data-testid="file-input"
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
          {selectedFile ? (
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
              <p style={{ color: THEME.COLORS.MEDIUM_GRAY, fontSize: '14px' }}>
                {MESSAGES.FILE_SIZE_INFO(maxSize)}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Error message from React Hook Form */}
      {errors && (
        <div style={{ 
          color: THEME.COLORS.ERROR,
          marginTop: '10px',
          padding: '10px',
          backgroundColor: THEME.COLORS.ERROR_BG,
          border: `1px solid ${THEME.COLORS.ERROR_BORDER}`,
          borderRadius: '4px'
        }}>
          {errors.message}
        </div>
      )}
    </form>
  );
};