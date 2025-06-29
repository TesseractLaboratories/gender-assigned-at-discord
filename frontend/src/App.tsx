import { useState } from 'react';
import { FileUpload } from './components/FileUpload';
import { Button } from './components/Button';
import { Alert } from './components/Alert';
import { DataPane } from './components/DataPane';
import { Help } from './components/Help';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BackendStatus } from './components/BackendStatus';
import { useApiState } from './hooks/useApiState';
import { AppState } from './types/api';
import { MESSAGES } from './constants/theme';
import './App.css';
import './styles/utilities.css';

function App() {
  // Help page state
  const [showHelp, setShowHelp] = useState(false);

  // Use custom hook for all API state management
  const {
    currentState,
    selectedFile,
    groupInfo,
    selectedGroup,
    loading,
    error,
    retryStatus,
    csvData,
    handleFileSelect,
    handleGroupSelect,
    handleDownload,
    handleBackToGroups,
    handleReset,
    clearError
  } = useApiState();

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
                <Button
                  key={group}
                  variant="primary"
                  onClick={() => handleGroupSelect(group)}
                  disabled={loading}
                  style={{ display: 'block', width: '100%', margin: '10px 0' }}
                >
                  Analyze {group} predictions
                </Button>
              ))}
            </div>
            <Button variant="secondary" onClick={handleReset}>
              Choose Different File
            </Button>
          </div>
        );

      case AppState.PROCESSING:
        return (
          <div className="processing">
            <h2>{MESSAGES.PROCESSING}</h2>
            <p>Analyzing {selectedGroup} predictions from {selectedFile?.name}</p>
            <div>{MESSAGES.PLEASE_WAIT}</div>
          </div>
        );

      case AppState.COMPLETE:
        return (
          <div className="complete">
            <h2>{MESSAGES.ANALYSIS_COMPLETE}</h2>
            <p>Successfully processed {selectedGroup} predictions from {selectedFile?.name}</p>
            <div style={{ margin: '20px 0' }}>
              <Button
                variant="success"
                onClick={handleDownload}
              >
                📥 Download CSV
              </Button>
              <Button variant="primary" onClick={handleBackToGroups}>
                ← Back to Group Selection
              </Button>
              <Button variant="secondary" onClick={handleReset}>
                🔄 Analyze Another File
              </Button>
            </div>
            
            {/* Data visualization pane - lazy loaded when expanded */}
            <DataPane
              csvData={csvData}
              selectedGroup={selectedGroup}
              fileName={selectedFile?.name}
            />
          </div>
        );

      default:
        return null;
    }
  };

  // Show help page if requested
  if (showHelp) {
    return <Help onClose={() => setShowHelp(false)} />;
  }

  // JSX return - this is what gets rendered to the browser
  return (
    <ErrorBoundary>
      <BackendStatus />
      <Button 
        variant="secondary" 
        size="small" 
        onClick={() => setShowHelp(true)}
        className="help-button-floating"
        style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 1000,
          margin: 0
        }}
      >
        Help
      </Button>
      
      <div className="App">
        <header>
          <h1>Discord Analytics Dashboard</h1>
          <p>Upload and analyze Discord user prediction data</p>
        </header>

        <main>
          {error && (
            <Alert variant="error" onClose={clearError}>
              {error}
            </Alert>
          )}

          {retryStatus && (
            <Alert variant="warning">
              {retryStatus}
            </Alert>
          )}

          {renderCurrentStep()}
        </main>

        {loading && (
          <div className="loading-overlay">
            Loading...
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}

export default App;
