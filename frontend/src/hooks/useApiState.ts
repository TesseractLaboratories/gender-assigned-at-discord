import { useState } from 'react';
import { apiService } from '../services/api';
import { AppState, type GroupInfo, type ApiResponse, type CsvData } from '../types/api';
import { MESSAGES } from '../constants/theme';
import { downloadCsv } from '../utils/csvUtils';

// Custom hook for API state management
// This separates API logic from UI components (similar to service layer in Java)
export const useApiState = () => {
  // Application state management
  const [currentState, setCurrentState] = useState<AppState>(AppState.FILE_UPLOAD);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [groupInfo, setGroupInfo] = useState<GroupInfo | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [retryStatus, setRetryStatus] = useState<string>('');
  const [csvData, setCsvData] = useState<CsvData | null>(null);
  const [csvCache, setCsvCache] = useState<Map<string, CsvData>>(new Map());

  // Handle file selection and group detection
  const handleFileSelect = async (file: File) => {
    setSelectedFile(file);
    setError('');
    setRetryStatus('');
    setLoading(true);

    const handleRetry = (attempt: number, maxRetries: number, delay: number) => {
      const delaySeconds = Math.round(delay / 1000);
      setRetryStatus(`Connection unstable, retrying in ${delaySeconds}s... (${attempt}/${maxRetries})`);
    };

    try {
      const response: ApiResponse<GroupInfo> = await apiService.detectGroups(file, handleRetry);
      
      if (response.success && response.body) {
        setGroupInfo(response.body);
        setCurrentState(AppState.GROUP_SELECTION);
      } else {
        setError(response.messages?.join(', ') || 'Failed to detect groups');
      }
    } catch (err) {
      setError(MESSAGES.PROCESSING_ERROR);
      console.error('Group detection error:', err);
    } finally {
      setLoading(false);
      setRetryStatus('');
    }
  };

  // Handle group selection and analysis
  const handleGroupSelect = async (group: string) => {
    if (!selectedFile) return;

    setSelectedGroup(group);
    
    // Check cache first
    const cachedCsvData = csvCache.get(group);
    if (cachedCsvData) {
      setCsvData(cachedCsvData);
      setCurrentState(AppState.COMPLETE);
      return;
    }

    setLoading(true);
    setRetryStatus('');
    setCurrentState(AppState.PROCESSING);

    const handleRetry = (attempt: number, maxRetries: number, delay: number) => {
      const delaySeconds = Math.round(delay / 1000);
      setRetryStatus(`Connection unstable, retrying in ${delaySeconds}s... (${attempt}/${maxRetries})`);
    };

    try {
      // Use JSON endpoint for better network reliability
      const response: ApiResponse<CsvData> = await apiService.analyzePredictionsAsJson(group, selectedFile, handleRetry);
      
      if (response.success && response.body) {
        setCsvData(response.body);
        
        // Cache the result
        setCsvCache(prev => new Map(prev).set(group, response.body));
        
        setCurrentState(AppState.COMPLETE);
      } else {
        setError(response.messages?.join(', ') || 'Failed to analyze predictions');
        setCurrentState(AppState.GROUP_SELECTION);
      }
    } catch (err) {
      setError(MESSAGES.ANALYSIS_ERROR);
      setCurrentState(AppState.GROUP_SELECTION);
      console.error('Analysis error:', err);
    } finally {
      setLoading(false);
      setRetryStatus('');
    }
  };

  // Handle CSV download using frontend CSV generation
  const handleDownload = () => {
    if (!csvData || !selectedGroup) return;

    // Use CSV utility to download the file
    downloadCsv(csvData, `${selectedGroup}_predictions.csv`);
  };

  // Go back to group selection (preserves cache)
  const handleBackToGroups = () => {
    setCurrentState(AppState.GROUP_SELECTION);
    setSelectedGroup('');
    setCsvData(null);
    setError('');
  };

  // Reset to start over
  const handleReset = () => {
    setCurrentState(AppState.FILE_UPLOAD);
    setSelectedFile(null);
    setGroupInfo(null);
    setSelectedGroup('');
    setError('');
    setCsvData(null);
    setCsvCache(new Map());
  };

  // Clear error state
  const clearError = () => {
    setError('');
    setRetryStatus('');
  };

  return {
    // State
    currentState,
    selectedFile,
    groupInfo,
    selectedGroup,
    loading,
    error,
    retryStatus,
    csvData,
    
    // Actions
    handleFileSelect,
    handleGroupSelect,
    handleDownload,
    handleBackToGroups,
    handleReset,
    clearError
  };
};