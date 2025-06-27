// API service layer for backend integration
// This is similar to creating a service class in Java - it encapsulates all API logic

import axios from 'axios';

export interface ApiResponse<T> {
  success: boolean;
  body?: T;
  code: number;
  messages?: string[];
}

export interface GroupInfo {
  availableGroups: string[];
  totalRecords: number;
}

// Base API class - similar to a Java service with dependency injection
class ApiService {
  private baseUrl = '/api'; // Uses proxy configuration we set up

  constructor() {
    // Configure axios defaults - similar to setting up RestTemplate in Spring
    axios.defaults.timeout = 30000; // 30 second timeout
  }

  // Method to detect available prediction groups
  async detectGroups(file: File): Promise<ApiResponse<GroupInfo>> {
    const formData = new FormData();
    formData.append('file', file);

    try {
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
    } catch (error) {
      console.error('Failed to detect groups:', error);
      throw error;
    }
  }

  // Method to analyze predictions and download CSV
  async analyzePredictions(group: string, file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);

    try {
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
    } catch (error) {
      console.error('Failed to analyze predictions:', error);
      throw error;
    }
  }

  // Health check method
  async healthCheck(): Promise<ApiResponse<string>> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/health`
      );
      return response.data;
    } catch (error) {
      console.error('Health check failed:', error);
      throw error;
    }
  }
}

// Export singleton instance - similar to @Service in Spring
export const apiService = new ApiService();