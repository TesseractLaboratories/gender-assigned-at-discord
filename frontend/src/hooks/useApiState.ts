import { useState } from 'react';
import { apiService } from '../services/api';
import { AppState, type GroupInfo, type ApiResponse } from '../types/api';
import { MESSAGES } from '../constants/theme';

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
  const [csvContent, setCsvContent] = useState<string>('');
  const [csvCache, setCsvCache] = useState<Map<string, string>>(new Map());

  // Handle file selection and group detection
  const handleFileSelect = async (file: File) => {
    setSelectedFile(file);
    setError('');
    setLoading(true);

    try {
      const response: ApiResponse<GroupInfo> = await apiService.detectGroups(file);
      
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
    }
  };

  // Handle group selection and analysis
  const handleGroupSelect = async (group: string) => {
    if (!selectedFile) return;

    setSelectedGroup(group);
    
    // Check cache first
    const cachedCsv = csvCache.get(group);
    if (cachedCsv) {
      setCsvContent(cachedCsv);
      setCurrentState(AppState.COMPLETE);
      return;
    }

    setLoading(true);
    setCurrentState(AppState.PROCESSING);

    try {
      const csvResult = await apiService.analyzePredictions(group, selectedFile);
      setCsvContent(csvResult);
      
      // Cache the result
      setCsvCache(prev => new Map(prev).set(group, csvResult));
      
      setCurrentState(AppState.COMPLETE);
    } catch (err) {
      setError(MESSAGES.ANALYSIS_ERROR);
      setCurrentState(AppState.GROUP_SELECTION);
      console.error('Analysis error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Handle CSV download
  const handleDownload = () => {
    if (!csvContent || !selectedGroup) return;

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

  // Go back to group selection (preserves cache)
  const handleBackToGroups = () => {
    setCurrentState(AppState.GROUP_SELECTION);
    setSelectedGroup('');
    setCsvContent('');
    setError('');
  };

  // Reset to start over
  const handleReset = () => {
    setCurrentState(AppState.FILE_UPLOAD);
    setSelectedFile(null);
    setGroupInfo(null);
    setSelectedGroup('');
    setError('');
    setCsvContent('');
    setCsvCache(new Map());
  };

  // Clear error state
  const clearError = () => {
    setError('');
  };

  return {
    // State
    currentState,
    selectedFile,
    groupInfo,
    selectedGroup,
    loading,
    error,
    csvContent,
    
    // Actions
    handleFileSelect,
    handleGroupSelect,
    handleDownload,
    handleBackToGroups,
    handleReset,
    clearError
  };
};