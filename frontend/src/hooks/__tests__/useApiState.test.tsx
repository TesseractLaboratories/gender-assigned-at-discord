import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useApiState } from '../useApiState';
import { apiService } from '../../services/api';
import { AppState } from '../../types/api';

// Mock the API service
vi.mock('../../services/api', () => ({
  apiService: {
    detectGroups: vi.fn(),
    analyzePredictions: vi.fn()
  }
}));

const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });

const mockGroupInfo = {
  availableGroups: ['gender', 'age'],
  totalRecords: 100
};

const mockCsvContent = 'day_pt,prediction,prediction_confidence\n2024-01-01,male,0.85';

describe('useApiState Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('CSV Caching Functionality', () => {
    it('should cache CSV results and avoid redundant API calls', async () => {
      const mockDetectGroups = vi.mocked(apiService.detectGroups);
      const mockAnalyzePredictions = vi.mocked(apiService.analyzePredictions);

      mockDetectGroups.mockResolvedValue({
        success: true,
        body: mockGroupInfo,
        code: 200,
        messages: []
      });
      mockAnalyzePredictions.mockResolvedValue(mockCsvContent);

      const { result } = renderHook(() => useApiState());

      // Setup: Upload file and detect groups
      await act(async () => {
        await result.current.handleFileSelect(mockFile);
      });

      expect(result.current.currentState).toBe(AppState.GROUP_SELECTION);

      // First group selection - should call API
      await act(async () => {
        await result.current.handleGroupSelect('gender');
      });

      expect(mockAnalyzePredictions).toHaveBeenCalledTimes(1);
      expect(mockAnalyzePredictions).toHaveBeenCalledWith('gender', mockFile, expect.any(Function));
      expect(result.current.currentState).toBe(AppState.COMPLETE);
      expect(result.current.csvContent).toBe(mockCsvContent);

      // Go back to group selection
      act(() => {
        result.current.handleBackToGroups();
      });

      expect(result.current.currentState).toBe(AppState.GROUP_SELECTION);
      expect(result.current.selectedGroup).toBe('');
      expect(result.current.csvContent).toBe('');

      // Select same group again - should use cache, not call API
      await act(async () => {
        await result.current.handleGroupSelect('gender');
      });

      expect(mockAnalyzePredictions).toHaveBeenCalledTimes(1); // Still only 1 call
      expect(result.current.currentState).toBe(AppState.COMPLETE);
      expect(result.current.csvContent).toBe(mockCsvContent);
    });

    it('should cache different groups separately', async () => {
      const mockDetectGroups = vi.mocked(apiService.detectGroups);
      const mockAnalyzePredictions = vi.mocked(apiService.analyzePredictions);

      mockDetectGroups.mockResolvedValue({
        success: true,
        body: mockGroupInfo,
        code: 200,
        messages: []
      });

      const genderCsv = 'day_pt,prediction\n2024-01-01,male';
      const ageCsv = 'day_pt,prediction\n2024-01-01,25-34';

      mockAnalyzePredictions
        .mockResolvedValueOnce(genderCsv)
        .mockResolvedValueOnce(ageCsv);

      const { result } = renderHook(() => useApiState());

      // Setup
      await act(async () => {
        await result.current.handleFileSelect(mockFile);
      });

      // Select gender group
      await act(async () => {
        await result.current.handleGroupSelect('gender');
      });

      expect(result.current.csvContent).toBe(genderCsv);

      // Go back and select age group
      act(() => {
        result.current.handleBackToGroups();
      });

      await act(async () => {
        await result.current.handleGroupSelect('age');
      });

      expect(result.current.csvContent).toBe(ageCsv);
      expect(mockAnalyzePredictions).toHaveBeenCalledTimes(2);

      // Go back and select gender again - should use cache
      act(() => {
        result.current.handleBackToGroups();
      });

      await act(async () => {
        await result.current.handleGroupSelect('gender');
      });

      expect(result.current.csvContent).toBe(genderCsv);
      expect(mockAnalyzePredictions).toHaveBeenCalledTimes(2); // Still only 2 calls
    });

    it('should clear cache when resetting', async () => {
      const mockDetectGroups = vi.mocked(apiService.detectGroups);
      const mockAnalyzePredictions = vi.mocked(apiService.analyzePredictions);

      mockDetectGroups.mockResolvedValue({
        success: true,
        body: mockGroupInfo,
        code: 200,
        messages: []
      });
      mockAnalyzePredictions.mockResolvedValue(mockCsvContent);

      const { result } = renderHook(() => useApiState());

      // Setup and cache data
      await act(async () => {
        await result.current.handleFileSelect(mockFile);
      });

      await act(async () => {
        await result.current.handleGroupSelect('gender');
      });

      expect(mockAnalyzePredictions).toHaveBeenCalledTimes(1);

      // Reset
      act(() => {
        result.current.handleReset();
      });

      expect(result.current.currentState).toBe(AppState.FILE_UPLOAD);
      expect(result.current.csvContent).toBe('');

      // Upload same file and select same group - should call API again (cache cleared)
      await act(async () => {
        await result.current.handleFileSelect(mockFile);
      });

      await act(async () => {
        await result.current.handleGroupSelect('gender');
      });

      expect(mockAnalyzePredictions).toHaveBeenCalledTimes(2); // New API call after reset
    });
  });

  describe('Navigation Functionality', () => {
    it('should handle back to groups navigation', async () => {
      const mockDetectGroups = vi.mocked(apiService.detectGroups);
      const mockAnalyzePredictions = vi.mocked(apiService.analyzePredictions);

      mockDetectGroups.mockResolvedValue({
        success: true,
        body: mockGroupInfo,
        code: 200,
        messages: []
      });
      mockAnalyzePredictions.mockResolvedValue(mockCsvContent);

      const { result } = renderHook(() => useApiState());

      // Complete flow to get to COMPLETE state
      await act(async () => {
        await result.current.handleFileSelect(mockFile);
      });

      await act(async () => {
        await result.current.handleGroupSelect('gender');
      });

      expect(result.current.currentState).toBe(AppState.COMPLETE);
      expect(result.current.selectedGroup).toBe('gender');
      expect(result.current.csvContent).toBe(mockCsvContent);

      // Navigate back to group selection
      act(() => {
        result.current.handleBackToGroups();
      });

      expect(result.current.currentState).toBe(AppState.GROUP_SELECTION);
      expect(result.current.selectedGroup).toBe('');
      expect(result.current.csvContent).toBe('');
      expect(result.current.error).toBe('');
      
      // Should preserve file and group info
      expect(result.current.selectedFile).toBe(mockFile);
      expect(result.current.groupInfo).toEqual(mockGroupInfo);
    });

    it('should preserve group info when navigating back', async () => {
      const mockDetectGroups = vi.mocked(apiService.detectGroups);
      mockDetectGroups.mockResolvedValue({
        success: true,
        body: mockGroupInfo,
        code: 200,
        messages: []
      });

      const { result } = renderHook(() => useApiState());

      await act(async () => {
        await result.current.handleFileSelect(mockFile);
      });

      const originalGroupInfo = result.current.groupInfo;

      // Navigate through states
      act(() => {
        result.current.handleBackToGroups();
      });

      expect(result.current.groupInfo).toEqual(originalGroupInfo);
      expect(result.current.selectedFile).toBe(mockFile);
    });
  });

  describe('Error Handling with Caching', () => {
    it('should handle API errors gracefully without affecting cache', async () => {
      const mockDetectGroups = vi.mocked(apiService.detectGroups);
      const mockAnalyzePredictions = vi.mocked(apiService.analyzePredictions);

      mockDetectGroups.mockResolvedValue({
        success: true,
        body: mockGroupInfo,
        code: 200,
        messages: []
      });

      // First call succeeds, second fails
      mockAnalyzePredictions
        .mockResolvedValueOnce(mockCsvContent)
        .mockRejectedValueOnce(new Error('API Error'));

      const { result } = renderHook(() => useApiState());

      await act(async () => {
        await result.current.handleFileSelect(mockFile);
      });

      // First group selection succeeds
      await act(async () => {
        await result.current.handleGroupSelect('gender');
      });

      expect(result.current.csvContent).toBe(mockCsvContent);

      // Back to groups
      act(() => {
        result.current.handleBackToGroups();
      });

      // Try to select age group - fails
      await act(async () => {
        await result.current.handleGroupSelect('age');
      });

      expect(result.current.error).toBeTruthy();
      expect(result.current.currentState).toBe(AppState.GROUP_SELECTION);

      // Select gender again - should still work from cache
      await act(async () => {
        await result.current.handleGroupSelect('gender');
      });

      expect(result.current.currentState).toBe(AppState.COMPLETE);
      expect(result.current.csvContent).toBe(mockCsvContent);
    });
  });
});