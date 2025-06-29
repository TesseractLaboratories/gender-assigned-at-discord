// API service layer for backend integration
// This is similar to creating a service class in Java - it encapsulates all API logic

import axios from 'axios';
import type { AxiosInstance, AxiosResponse, AxiosError } from 'axios';
import type { 
  ApiResponse, 
  LegacyApiResponse, 
  GroupInfo, 
  CsvData, 
  ApiError,
  isSuccessResponse,
  isErrorResponse 
} from '../types/api';

// Enhanced API configuration types
interface ApiConfig {
  readonly timeout: number;
  readonly maxRetries: number;
  readonly baseDelay: number;
  readonly enableLogging: boolean;
}

// Retry operation type with better constraints
type ApiOperation<T> = () => Promise<AxiosResponse<T>>;
type RetryHandler = (attempt: number, maxRetries: number, delay: number) => void;

// Base API class - similar to a Java service with dependency injection
class ApiService {
  private readonly baseUrl = '/api'; // Uses proxy configuration we set up
  private readonly axiosInstance: AxiosInstance;
  private readonly config: ApiConfig;

  constructor(config: Partial<ApiConfig> = {}) {
    // Default configuration with enhanced settings
    this.config = {
      timeout: 20000, // 20 second timeout
      maxRetries: 2,
      baseDelay: 500,
      enableLogging: true,
      ...config
    };

    // Create configured axios instance
    this.axiosInstance = axios.create({
      timeout: this.config.timeout,
      baseURL: this.baseUrl
    });

    this.setupInterceptors();
  }

  // Setup axios interceptors for enhanced error handling and logging
  private setupInterceptors(): void {
    // Request interceptor - add logging and common headers
    this.axiosInstance.interceptors.request.use(
      (config) => {
        if (this.config.enableLogging) {
          console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`);
        }
        
        // Add common headers
        config.headers = {
          ...config.headers,
          'Accept': 'application/json',
        };
        
        return config;
      },
      (error) => {
        if (this.config.enableLogging) {
          console.error('[API] Request error:', error);
        }
        return Promise.reject(this.createApiError(error));
      }
    );

    // Response interceptor - handle common error scenarios
    this.axiosInstance.interceptors.response.use(
      (response) => {
        if (this.config.enableLogging && response.status >= 200 && response.status < 300) {
          console.log(`[API] ${response.config.method?.toUpperCase()} ${response.config.url} - ${response.status}`);
        }
        return response;
      },
      (error: AxiosError) => {
        const apiError = this.createApiError(error);
        if (this.config.enableLogging) {
          console.error(`[API] ${error.config?.method?.toUpperCase()} ${error.config?.url} - Error:`, apiError);
        }
        return Promise.reject(apiError);
      }
    );
  }

  // Enhanced error creation with specific error types
  private createApiError(error: unknown): ApiError {
    if (axios.isAxiosError(error)) {
      // Network errors
      if (!error.response) {
        return {
          type: 'NETWORK_ERROR',
          code: 0,
          message: 'Network error - please check your connection',
          details: { originalError: error.message }
        };
      }

      // Server errors with response
      const status = error.response.status;
      const data = error.response.data;

      if (status >= 500) {
        return {
          type: 'SERVER_ERROR',
          code: status,
          message: data?.message || 'Internal server error',
          details: { status, data }
        };
      }

      if (status >= 400) {
        return {
          type: 'VALIDATION_ERROR',
          code: status,
          message: data?.message || 'Validation error',
          details: { status, data }
        };
      }
    }

    // Generic processing errors
    return {
      type: 'PROCESSING_ERROR',
      code: -1,
      message: error instanceof Error ? error.message : 'Unknown error occurred',
      details: { originalError: String(error) }
    };
  }

  // Enhanced retry logic with better error handling and configuration
  private async retryWithBackoff<T>(
    operation: ApiOperation<T>,
    onRetry?: RetryHandler
  ): Promise<T> {
    let lastError: ApiError | unknown;
    const maxRetries = this.config.maxRetries;
    const baseDelay = this.config.baseDelay;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await operation();
        return response.data;
      } catch (error) {
        lastError = error;
        
        // Don't retry on final attempt
        if (attempt === maxRetries) {
          break;
        }
        
        // Don't retry on certain error types
        if (error && typeof error === 'object' && 'type' in error) {
          const apiError = error as ApiError;
          if (apiError.type === 'VALIDATION_ERROR' || apiError.code === 400) {
            // Don't retry validation errors
            break;
          }
        }
        
        // Calculate delay with exponential backoff and jitter
        const delay = baseDelay * Math.pow(1.5, attempt);
        const jitter = Math.random() * 0.1 * delay;
        const totalDelay = delay + jitter;
        
        if (this.config.enableLogging) {
          console.warn(`API call failed (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${Math.round(totalDelay)}ms:`, error);
        }
        
        // Notify caller about retry
        if (onRetry) {
          onRetry(attempt + 1, maxRetries + 1, totalDelay);
        }
        
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, totalDelay));
      }
    }
    
    throw lastError;
  }

  // Legacy retry method for backward compatibility
  private async legacyRetryWithBackoff<T>(
    operation: () => Promise<T>,
    maxRetries: number = 2,
    baseDelay: number = 500,
    onRetry?: RetryHandler
  ): Promise<T> {
    // Wrap legacy operation for new retry logic
    const wrappedOperation: ApiOperation<T> = async () => {
      const result = await operation();
      return { data: result } as AxiosResponse<T>;
    };
    
    return this.retryWithBackoff(wrappedOperation, onRetry);
  }

  // Enhanced method to detect available prediction groups
  async detectGroups(file: File, onRetry?: RetryHandler): Promise<LegacyApiResponse<GroupInfo>> {
    try {
      const result = await this.retryWithBackoff(async () => {
        const formData = new FormData();
        formData.append('file', file);

        return this.axiosInstance.post<LegacyApiResponse<GroupInfo>>(
          '/groups',
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          }
        );
      }, onRetry);
      
      return result;
    } catch (error) {
      // Convert enhanced error back to legacy format for backward compatibility
      if (error && typeof error === 'object' && 'type' in error) {
        const apiError = error as ApiError;
        return {
          success: false,
          code: apiError.code,
          messages: [apiError.message]
        };
      }
      
      throw error;
    }
  }

  // Enhanced method to analyze predictions and download CSV  
  async analyzePredictions(group: string, file: File, onRetry?: RetryHandler): Promise<string> {
    return this.legacyRetryWithBackoff(async () => {
      const formData = new FormData();
      formData.append('file', file);

      const response = await this.axiosInstance.post(
        `/analyze/${group}`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          responseType: 'text', // Expecting CSV text response
        }
      );
      return response.data;
    }, this.config.maxRetries, this.config.baseDelay, onRetry);
  }

  // Enhanced method to analyze predictions and return structured JSON data
  // This is more network-friendly for large datasets than raw CSV
  async analyzePredictionsAsJson(group: string, file: File, onRetry?: RetryHandler): Promise<LegacyApiResponse<CsvData>> {
    try {
      const result = await this.retryWithBackoff(async () => {
        const formData = new FormData();
        formData.append('file', file);

        return this.axiosInstance.post<LegacyApiResponse<CsvData>>(
          `/analyze-json/${group}`,
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
            responseType: 'json', // Expecting JSON response
          }
        );
      }, onRetry);
      
      return result;
    } catch (error) {
      // Convert enhanced error back to legacy format for backward compatibility
      if (error && typeof error === 'object' && 'type' in error) {
        const apiError = error as ApiError;
        return {
          success: false,
          code: apiError.code,
          messages: [apiError.message]
        };
      }
      
      throw error;
    }
  }

  // Enhanced health check method
  async healthCheck(): Promise<LegacyApiResponse<string>> {
    try {
      const result = await this.retryWithBackoff(async () => {
        return this.axiosInstance.get<LegacyApiResponse<string>>('/health');
      });
      
      return result;
    } catch (error) {
      // Convert enhanced error back to legacy format for backward compatibility
      if (error && typeof error === 'object' && 'type' in error) {
        const apiError = error as ApiError;
        return {
          success: false,
          code: apiError.code,
          messages: [apiError.message]
        };
      }
      
      throw error;
    }
  }

  // Configuration methods for runtime adjustments
  enableLogging(enabled: boolean = true): void {
    (this.config as any).enableLogging = enabled;
  }

  setTimeout(timeout: number): void {
    (this.config as any).timeout = timeout;
    this.axiosInstance.defaults.timeout = timeout;
  }

  setMaxRetries(maxRetries: number): void {
    (this.config as any).maxRetries = maxRetries;
  }
}

// Export singleton instance - similar to @Service in Spring
export const apiService = new ApiService();