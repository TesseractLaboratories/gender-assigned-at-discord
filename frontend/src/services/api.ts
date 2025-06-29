// API service layer for backend integration
// This is similar to creating a service class in Java - it encapsulates all API logic

import axios from 'axios';
import type { ApiResponse, GroupInfo, CsvData } from '../types/api';

// Base API class - similar to a Java service with dependency injection
class ApiService {
  private baseUrl = '/api'; // Uses proxy configuration we set up

  constructor() {
    // Configure axios defaults - optimized for JSON endpoint reliability
    axios.defaults.timeout = 20000; // 20 second timeout (reduced from 30s)
  }

  // Optimized retry logic - fewer retries due to improved network reliability
  private async retryWithBackoff<T>(
    operation: () => Promise<T>,
    maxRetries: number = 2,
    baseDelay: number = 500,
    onRetry?: (attempt: number, maxRetries: number, delay: number) => void
  ): Promise<T> {
    let lastError: unknown;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        
        // Don't retry on final attempt
        if (attempt === maxRetries) {
          break;
        }
        
        // Calculate delay with exponential backoff and jitter (reduced delays)
        const delay = baseDelay * Math.pow(1.5, attempt); // Gentler exponential backoff
        const jitter = Math.random() * 0.1 * delay; // 10% jitter
        const totalDelay = delay + jitter;
        
        console.warn(`API call failed (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${Math.round(totalDelay)}ms:`, error);
        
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

  // Method to detect available prediction groups
  async detectGroups(file: File, onRetry?: (attempt: number, maxRetries: number, delay: number) => void): Promise<ApiResponse<GroupInfo>> {
    return this.retryWithBackoff(async () => {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post(
        `${this.baseUrl}/groups`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      return response.data;
    }, 2, 500, onRetry);
  }

  // Method to analyze predictions and download CSV
  async analyzePredictions(group: string, file: File, onRetry?: (attempt: number, maxRetries: number, delay: number) => void): Promise<string> {
    return this.retryWithBackoff(async () => {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post(
        `${this.baseUrl}/analyze/${group}`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          responseType: 'text', // Expecting CSV text response
        }
      );
      return response.data;
    }, 2, 500, onRetry);
  }

  // Method to analyze predictions and return structured JSON data
  // This is more network-friendly for large datasets than raw CSV
  async analyzePredictionsAsJson(group: string, file: File, onRetry?: (attempt: number, maxRetries: number, delay: number) => void): Promise<ApiResponse<CsvData>> {
    return this.retryWithBackoff(async () => {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post(
        `${this.baseUrl}/analyze-json/${group}`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          responseType: 'json', // Expecting JSON response
        }
      );
      return response.data;
    }, 2, 500, onRetry);
  }

  // Health check method
  async healthCheck(): Promise<ApiResponse<string>> {
    return this.retryWithBackoff(async () => {
      const response = await axios.get(
        `${this.baseUrl}/health`
      );
      return response.data;
    });
  }
}

// Export singleton instance - similar to @Service in Spring
export const apiService = new ApiService();