import React, { useState } from 'react';
import { FileUpload } from './components/FileUpload';
import { apiService, type GroupInfo, type ApiResponse } from './services/api';
import './App.css';

// Application state enum - similar to enum in Java
enum AppState {
  FILE_UPLOAD = 'FILE_UPLOAD',
  GROUP_SELECTION = 'GROUP_SELECTION',
  PROCESSING = 'PROCESSING',
  COMPLETE = 'COMPLETE'
}

function App() {
  // State management - think of these as private fields in a Java class
  const [currentState, setCurrentState] = useState<AppState>(AppState.FILE_UPLOAD);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [groupInfo, setGroupInfo] = useState<GroupInfo | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [csvContent, setCsvContent] = useState<string>('');

  // Event handlers - similar to methods in Java

  // Handle file selection from FileUpload component
  const handleFileSelect = async (file: File) => {
    setSelectedFile(file);
    setError('');
    setLoading(true);

    try {
      // Call API to detect groups - similar to calling a service method
      const response: ApiResponse<GroupInfo> = await apiService.detectGroups(file);
      
      if (response.success && response.body) {
        setGroupInfo(response.body);
        setCurrentState(AppState.GROUP_SELECTION);
      } else {
        setError(response.messages?.join(', ') || 'Failed to detect groups');
      }
    } catch (err) {
      setError('Failed to process file. Please check your connection and try again.');
      console.error('Group detection error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Handle group selection
  const handleGroupSelect = async (group: string) => {
    if (!selectedFile) return;

    setSelectedGroup(group);
    setLoading(true);
    setCurrentState(AppState.PROCESSING);

    try {
      // Call API to analyze predictions
      const csvResult = await apiService.analyzePredictions(group, selectedFile);
      setCsvContent(csvResult);
      setCurrentState(AppState.COMPLETE);
    } catch (err) {
      setError('Failed to analyze predictions. Please try again.');
      setCurrentState(AppState.GROUP_SELECTION);
      console.error('Analysis error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Handle CSV download
  const handleDownload = () => {
    if (!csvContent || !selectedGroup) return;

    // Create blob and download - browser API for file downloads
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${selectedGroup}_predictions.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  // Reset to start over
  const handleReset = () => {
    setCurrentState(AppState.FILE_UPLOAD);
    setSelectedFile(null);
    setGroupInfo(null);
    setSelectedGroup('');
    setError('');
    setCsvContent('');
  };

  // Render different UI based on current state - similar to switch statement
  const renderCurrentStep = () => {
    switch (currentState) {
      case AppState.FILE_UPLOAD:
        return (
          <div>
            <h2>Upload Prediction Data</h2>
            <p>Select a JSON file containing Discord user prediction data to analyze.</p>
            <FileUpload onFileSelect={handleFileSelect} disabled={loading} />
          </div>
        );

      case AppState.GROUP_SELECTION:
        return (
          <div className="group-selection">
            <h2>Select Prediction Group</h2>
            <p>Found {groupInfo?.totalRecords} records with the following prediction groups:</p>
            <div className="group-buttons">
              {groupInfo?.availableGroups.map((group) => (
                <button
                  key={group}
                  className="group-button"
                  onClick={() => handleGroupSelect(group)}
                  disabled={loading}
                >
                  Analyze {group} predictions
                </button>
              ))}
            </div>
            <button className="secondary" onClick={handleReset}>
              Choose Different File
            </button>
          </div>
        );

      case AppState.PROCESSING:
        return (
          <div className="processing">
            <h2>Processing...</h2>
            <p>Analyzing {selectedGroup} predictions from {selectedFile?.name}</p>
            <div>⏳ Please wait...</div>
          </div>
        );

      case AppState.COMPLETE:
        return (
          <div className="complete">
            <h2>Analysis Complete!</h2>
            <p>Successfully processed {selectedGroup} predictions from {selectedFile?.name}</p>
            <div style={{ margin: '20px 0' }}>
              <button
                className="download-button"
                onClick={handleDownload}
              >
                📥 Download CSV
              </button>
              <button className="secondary" onClick={handleReset}>
                🔄 Analyze Another File
              </button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  // JSX return - this is what gets rendered to the browser
  return (
    <div className="App">
      <header>
        <h1>Discord Analytics Dashboard</h1>
        <p>Upload and analyze Discord user prediction data</p>
      </header>

      <main>
        {error && (
          <div className="alert error">
            {error}
          </div>
        )}

        {renderCurrentStep()}
      </main>

      {loading && (
        <div className="loading-overlay">
          Loading...
        </div>
      )}
    </div>
  );
}

export default App;
