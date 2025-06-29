import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiService } from '../api';

// Mock axios with complete interface
vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => ({
      post: vi.fn(),
      get: vi.fn(),
      defaults: {},
      interceptors: {
        request: { use: vi.fn() },
        response: { use: vi.fn() }
      }
    })),
    post: vi.fn(),
    get: vi.fn(),
    defaults: {},
    isAxiosError: vi.fn()
  }
}));

import axios from 'axios';

const mockedAxios = vi.mocked(axios);
const mockAxiosInstance = {
  post: vi.fn(),
  get: vi.fn(),
  defaults: {},
  interceptors: {
    request: { use: vi.fn() },
    response: { use: vi.fn() }
  }
};

// Mock the axios.create to return our mock instance
mockedAxios.create.mockReturnValue(mockAxiosInstance as any);

describe('API Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('detectGroups', () => {
    it('should successfully detect groups', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const mockResponse = {
        data: {
          success: true,
          body: {
            availableGroups: ['gender', 'age'],
            totalRecords: 166
          },
          code: 200,
          messages: []
        }
      };

      mockAxiosInstance.post.mockResolvedValueOnce(mockResponse);

      const result = await apiService.detectGroups(mockFile);

      expect(mockAxiosInstance.post).toHaveBeenCalledWith('/groups', expect.any(FormData), {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      expect(result).toEqual(mockResponse.data);
    });

    it('should handle API errors by throwing', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const mockError = new Error('API Error');

      // Mock all retry attempts to fail
      mockAxiosInstance.post.mockRejectedValue(mockError);

      const errorPromise = apiService.detectGroups(mockFile);
      
      // Fast-forward all timers to complete retries
      await vi.runAllTimersAsync();

      await expect(errorPromise).rejects.toThrow('API Error');
    });

    it('should create FormData with correct file field', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const mockResponse = {
        data: {
          success: true,
          body: { availableGroups: [], totalRecords: 0 },
          code: 200
        }
      };

      mockAxiosInstance.post.mockResolvedValueOnce(mockResponse);

      await apiService.detectGroups(mockFile);

      const formDataCall = mockAxiosInstance.post.mock.calls[0];
      const formData = formDataCall[1] as FormData;
      
      expect(formData.get('file')).toBe(mockFile);
    });

    it('should use correct API endpoint', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const mockResponse = { data: { success: true, body: {}, code: 200 } };

      mockAxiosInstance.post.mockResolvedValueOnce(mockResponse);

      await apiService.detectGroups(mockFile);

      expect(mockAxiosInstance.post).toHaveBeenCalledWith('/groups', expect.any(FormData), expect.any(Object));
    });
  });

  describe('analyzePredictions', () => {
    it('should successfully analyze predictions', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const group = 'gender';
      const mockCsvData = 'day_pt,prediction,prediction_confidence,female,male,model_version,user_id\n2023-01-01,male,0.75,0.25,0.75,2023-01-01T00:00:00.000000Z,123';
      
      const mockResponse = {
        data: mockCsvData
      };

      mockAxiosInstance.post.mockResolvedValueOnce(mockResponse);

      const result = await apiService.analyzePredictions(group, mockFile);

      expect(mockAxiosInstance.post).toHaveBeenCalledWith(`/analyze/${group}`, expect.any(FormData), {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        responseType: 'text',
      });

      expect(result).toBe(mockCsvData);
    });

    it('should handle API errors during analysis', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const group = 'gender';
      const mockError = new Error('Analysis failed');

      // Mock all retry attempts to fail
      mockAxiosInstance.post.mockRejectedValue(mockError);

      const errorPromise = apiService.analyzePredictions(group, mockFile);
      
      // Fast-forward all timers to complete retries
      await vi.runAllTimersAsync();

      await expect(errorPromise).rejects.toThrow('Analysis failed');
    });

    it('should create FormData with correct file field for analysis', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const group = 'age';
      const mockResponse = { data: 'csv,data\ntest,value' };

      mockAxiosInstance.post.mockResolvedValueOnce(mockResponse);

      await apiService.analyzePredictions(group, mockFile);

      const formDataCall = mockAxiosInstance.post.mock.calls[0];
      const formData = formDataCall[1] as FormData;
      
      expect(formData.get('file')).toBe(mockFile);
    });

    it('should handle special characters in group names', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const group = 'age-range_v2';
      const mockResponse = { data: 'csv,data' };

      mockAxiosInstance.post.mockResolvedValueOnce(mockResponse);

      await apiService.analyzePredictions(group, mockFile);

      expect(mockAxiosInstance.post).toHaveBeenCalledWith('/analyze/age-range_v2', expect.any(FormData), expect.any(Object));
    });

    it('should use text response type for CSV data', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const group = 'test';
      const mockResponse = { data: 'csv,data' };

      mockAxiosInstance.post.mockResolvedValueOnce(mockResponse);

      await apiService.analyzePredictions(group, mockFile);

      expect(mockAxiosInstance.post).toHaveBeenCalledWith(
        expect.any(String), 
        expect.any(FormData), 
        expect.objectContaining({
          responseType: 'text'
        })
      );
    });
  });

  describe('healthCheck', () => {
    it('should successfully perform health check', async () => {
      const mockResponse = {
        data: 'Discord Analytics API is running'
      };

      mockAxiosInstance.get.mockResolvedValueOnce(mockResponse);

      const result = await apiService.healthCheck();

      expect(mockAxiosInstance.get).toHaveBeenCalledWith('/health');

      expect(result).toBe('Discord Analytics API is running');
    });

    it('should handle health check failures', async () => {
      const mockError = new Error('Health check failed');

      // Mock all retry attempts to fail
      mockAxiosInstance.get.mockRejectedValue(mockError);

      const errorPromise = apiService.healthCheck();
      
      // Fast-forward all timers to complete retries
      await vi.runAllTimersAsync();

      await expect(errorPromise).rejects.toThrow('Health check failed');
    });

    it('should use correct health check endpoint', async () => {
      const mockResponse = { data: 'OK' };

      mockAxiosInstance.get.mockResolvedValueOnce(mockResponse);

      await apiService.healthCheck();

      expect(mockAxiosInstance.get).toHaveBeenCalledWith('/health');
    });
  });

  describe('Request Configuration', () => {
    it('should set multipart form data headers for file uploads', async () => {
      const mockFile = new File(['test'], 'test.json');
      
      mockAxiosInstance.post.mockResolvedValue({ data: { success: true, body: {}, code: 200 } });

      await apiService.detectGroups(mockFile);
      await apiService.analyzePredictions('test', mockFile);

      // Check that all file upload calls used correct headers
      mockAxiosInstance.post.mock.calls.forEach(call => {
        const config = call[2];
        expect(config.headers['Content-Type']).toBe('multipart/form-data');
      });
    });

    it('should handle FormData creation properly', async () => {
      const mockFile = new File(['test content'], 'test.json', { type: 'application/json' });
      const mockResponse = { data: { success: true, body: {}, code: 200 } };
      
      mockAxiosInstance.post.mockResolvedValue(mockResponse);

      await apiService.detectGroups(mockFile);

      // Verify FormData was created and file was appended
      const call = mockAxiosInstance.post.mock.calls[0];
      const formData = call[1] as FormData;
      expect(formData).toBeInstanceOf(FormData);
      expect(formData.get('file')).toBe(mockFile);
    });
  });

  describe('Error Handling', () => {
    it('should log errors and re-throw them for detectGroups', async () => {
      const mockFile = new File(['test'], 'test.json');
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const mockError = new Error('Test error');

      mockAxiosInstance.post.mockRejectedValue(mockError);

      const errorPromise = apiService.detectGroups(mockFile);
      
      // Fast-forward all timers to complete retries
      await vi.runAllTimersAsync();

      await expect(errorPromise).rejects.toThrow('Test error');
      
      // Should have logged retry warnings
      expect(consoleSpy).toHaveBeenCalled();
      
      consoleSpy.mockRestore();
    });

    it('should log errors and re-throw them for analyzePredictions', async () => {
      const mockFile = new File(['test'], 'test.json');
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const mockError = new Error('Test error');

      mockAxiosInstance.post.mockRejectedValue(mockError);

      const errorPromise = apiService.analyzePredictions('test', mockFile);
      
      // Fast-forward all timers to complete retries
      await vi.runAllTimersAsync();

      await expect(errorPromise).rejects.toThrow('Test error');
      
      // Should have logged retry warnings
      expect(consoleSpy).toHaveBeenCalled();
      
      consoleSpy.mockRestore();
    });

    it('should log errors and re-throw them for healthCheck', async () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const mockError = new Error('Test error');

      mockAxiosInstance.get.mockRejectedValue(mockError);

      const errorPromise = apiService.healthCheck();
      
      // Fast-forward all timers to complete retries
      await vi.runAllTimersAsync();

      await expect(errorPromise).rejects.toThrow('Test error');
      
      // Should have logged retry warnings
      expect(consoleSpy).toHaveBeenCalled();
      
      consoleSpy.mockRestore();
    });
  });

  describe('Service Initialization', () => {
    it('should configure axios timeout on initialization', () => {
      // The service is already initialized when imported, so we can check if defaults were set
      expect(axios.defaults.timeout).toBe(20000); // Optimized from 30s to 20s
    });
  });
});