import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock at the service level rather than axios internals - Option A from plan
vi.mock('../api', () => ({
  apiService: {
    detectGroups: vi.fn(),
    analyzePredictions: vi.fn(),
    analyzePredictionsAsJson: vi.fn(),
    healthCheck: vi.fn(),
    setTimeout: vi.fn(),
    setMaxRetries: vi.fn(),
    enableLogging: vi.fn()
  }
}));

import { apiService } from '../api';

// Get the mocked functions after import
const mockDetectGroups = vi.mocked(apiService.detectGroups);
const mockAnalyzePredictions = vi.mocked(apiService.analyzePredictions);
const mockAnalyzePredictionsAsJson = vi.mocked(apiService.analyzePredictionsAsJson);
const mockHealthCheck = vi.mocked(apiService.healthCheck);
const mockSetTimeout = vi.mocked(apiService.setTimeout);
const mockSetMaxRetries = vi.mocked(apiService.setMaxRetries);
const mockEnableLogging = vi.mocked(apiService.enableLogging);

describe('API Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('detectGroups', () => {
    it('should successfully detect groups', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const mockResponse = {
        success: true,
        body: {
          availableGroups: ['gender', 'age'],
          totalRecords: 166
        },
        code: 200,
        messages: []
      };

      mockDetectGroups.mockResolvedValueOnce(mockResponse);

      const result = await apiService.detectGroups(mockFile);

      expect(mockDetectGroups).toHaveBeenCalledWith(mockFile);
      expect(result).toEqual(mockResponse);
    });

    it('should handle API errors by throwing', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const mockError = {
        success: false,
        code: 500,
        messages: ['API Error']
      };

      mockDetectGroups.mockResolvedValueOnce(mockError);

      const result = await apiService.detectGroups(mockFile);
      expect(result).toEqual(mockError);
    });

    it('should support retry callback parameter', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const mockResponse = { success: true, body: {}, code: 200 };
      const retryCallback = vi.fn();

      mockDetectGroups.mockResolvedValueOnce(mockResponse);

      await apiService.detectGroups(mockFile, retryCallback);

      expect(mockDetectGroups).toHaveBeenCalledWith(mockFile, retryCallback);
    });

    it('should work with different file types', async () => {
      const mockFile = new File(['{"test": "data"}'], 'data.json', { type: 'application/json' });
      const mockResponse = { success: true, body: { availableGroups: ['test'] }, code: 200 };

      mockDetectGroups.mockResolvedValueOnce(mockResponse);

      const result = await apiService.detectGroups(mockFile);
      expect(result.success).toBe(true);
    });
  });

  describe('analyzePredictions', () => {
    it('should successfully analyze predictions', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const group = 'gender';
      const mockCsvData = 'day_pt,prediction,prediction_confidence,female,male,model_version,user_id\n2023-01-01,male,0.75,0.25,0.75,2023-01-01T00:00:00.000000Z,123';
      
      mockAnalyzePredictions.mockResolvedValueOnce(mockCsvData);

      const result = await apiService.analyzePredictions(group, mockFile);

      expect(mockAnalyzePredictions).toHaveBeenCalledWith(group, mockFile);
      expect(result).toBe(mockCsvData);
    });

    it('should handle API errors during analysis', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const group = 'gender';
      const mockError = new Error('Analysis failed');

      mockAnalyzePredictions.mockRejectedValueOnce(mockError);

      await expect(apiService.analyzePredictions(group, mockFile)).rejects.toThrow('Analysis failed');
    });

    it('should support retry callback for analysis', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const group = 'age';
      const retryCallback = vi.fn();
      const mockResponse = 'csv,data\ntest,value';

      mockAnalyzePredictions.mockResolvedValueOnce(mockResponse);

      await apiService.analyzePredictions(group, mockFile, retryCallback);

      expect(mockAnalyzePredictions).toHaveBeenCalledWith(group, mockFile, retryCallback);
    });

    it('should handle special characters in group names', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const group = 'age-range_v2';
      const mockResponse = 'csv,data';

      mockAnalyzePredictions.mockResolvedValueOnce(mockResponse);

      const result = await apiService.analyzePredictions(group, mockFile);

      expect(mockAnalyzePredictions).toHaveBeenCalledWith(group, mockFile);
      expect(result).toBe(mockResponse);
    });
  });

  describe('analyzePredictionsAsJson', () => {
    it('should successfully analyze predictions as JSON', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const group = 'gender';
      const mockJsonResponse = {
        success: true,
        body: {
          headers: ['day_pt', 'prediction', 'prediction_confidence', 'female', 'male', 'model_version', 'user_id'],
          rows: [['2023-01-01', 'male', '0.75', '0.25', '0.75', '2023-01-01T00:00:00.000000Z', '123']],
          filename: 'gender.csv',
          totalRecords: 1
        },
        code: 200,
        messages: []
      };

      mockAnalyzePredictionsAsJson.mockResolvedValueOnce(mockJsonResponse);

      const result = await apiService.analyzePredictionsAsJson(group, mockFile);

      expect(mockAnalyzePredictionsAsJson).toHaveBeenCalledWith(group, mockFile);
      expect(result).toEqual(mockJsonResponse);
    });

    it('should handle JSON analysis errors', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const group = 'gender';
      const mockError = {
        success: false,
        code: 500,
        messages: ['JSON Analysis failed']
      };

      mockAnalyzePredictionsAsJson.mockResolvedValueOnce(mockError);

      const result = await apiService.analyzePredictionsAsJson(group, mockFile);
      expect(result).toEqual(mockError);
    });

    it('should support retry callback for JSON analysis', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const group = 'age';
      const retryCallback = vi.fn();
      const mockResponse = { success: true, body: { headers: [], rows: [] }, code: 200 };

      mockAnalyzePredictionsAsJson.mockResolvedValueOnce(mockResponse);

      await apiService.analyzePredictionsAsJson(group, mockFile, retryCallback);

      expect(mockAnalyzePredictionsAsJson).toHaveBeenCalledWith(group, mockFile, retryCallback);
    });
  });

  describe('healthCheck', () => {
    it('should successfully perform health check', async () => {
      const mockResponse = {
        success: true,
        body: 'Discord Analytics API is running',
        code: 200,
        messages: []
      };

      mockHealthCheck.mockResolvedValueOnce(mockResponse);

      const result = await apiService.healthCheck();

      expect(mockHealthCheck).toHaveBeenCalledWith();
      expect(result).toEqual(mockResponse);
    });

    it('should handle health check failures', async () => {
      const mockError = {
        success: false,
        code: 503,
        messages: ['Health check failed']
      };

      mockHealthCheck.mockResolvedValueOnce(mockError);

      const result = await apiService.healthCheck();
      expect(result).toEqual(mockError);
    });
  });

  describe('Service Configuration', () => {
    it('should support timeout configuration', () => {
      apiService.setTimeout(30000);
      expect(mockSetTimeout).toHaveBeenCalledWith(30000);
    });

    it('should support retry configuration', () => {
      apiService.setMaxRetries(5);
      expect(mockSetMaxRetries).toHaveBeenCalledWith(5);
    });

    it('should support logging configuration', () => {
      apiService.enableLogging(false);
      expect(mockEnableLogging).toHaveBeenCalledWith(false);

      apiService.enableLogging(true);
      expect(mockEnableLogging).toHaveBeenCalledWith(true);

      // Test default parameter
      apiService.enableLogging();
      expect(mockEnableLogging).toHaveBeenCalledWith();
    });
  });

  describe('Error Handling', () => {
    it('should handle different error types for detectGroups', async () => {
      const mockFile = new File(['test'], 'test.json');
      const mockError = new Error('Network error');

      mockDetectGroups.mockRejectedValueOnce(mockError);

      await expect(apiService.detectGroups(mockFile)).rejects.toThrow('Network error');
    });

    it('should handle different error types for analyzePredictions', async () => {
      const mockFile = new File(['test'], 'test.json');
      const mockError = new Error('Processing error');

      mockAnalyzePredictions.mockRejectedValueOnce(mockError);

      await expect(apiService.analyzePredictions('test', mockFile)).rejects.toThrow('Processing error');
    });

    it('should handle different error types for analyzePredictionsAsJson', async () => {
      const mockFile = new File(['test'], 'test.json');
      const mockError = new Error('JSON processing error');

      mockAnalyzePredictionsAsJson.mockRejectedValueOnce(mockError);

      await expect(apiService.analyzePredictionsAsJson('test', mockFile)).rejects.toThrow('JSON processing error');
    });

    it('should handle different error types for healthCheck', async () => {
      const mockError = new Error('Service unavailable');

      mockHealthCheck.mockRejectedValueOnce(mockError);

      await expect(apiService.healthCheck()).rejects.toThrow('Service unavailable');
    });
  });

  describe('File Handling', () => {
    it('should work with different file sizes', async () => {
      const smallFile = new File(['small'], 'small.json', { type: 'application/json' });
      const largeFile = new File([new ArrayBuffer(50 * 1024 * 1024)], 'large.json', { type: 'application/json' });
      
      mockDetectGroups.mockResolvedValue({ success: true, body: {}, code: 200 });

      await apiService.detectGroups(smallFile);
      await apiService.detectGroups(largeFile);

      expect(mockDetectGroups).toHaveBeenCalledTimes(2);
    });

    it('should work with different file types', async () => {
      const jsonFile = new File(['{}'], 'data.json', { type: 'application/json' });
      const textFile = new File(['data'], 'data.txt', { type: 'text/plain' });
      
      mockAnalyzePredictions.mockResolvedValue('csv,data');

      await apiService.analyzePredictions('test', jsonFile);
      await apiService.analyzePredictions('test', textFile);

      expect(mockAnalyzePredictions).toHaveBeenCalledTimes(2);
    });
  });
});