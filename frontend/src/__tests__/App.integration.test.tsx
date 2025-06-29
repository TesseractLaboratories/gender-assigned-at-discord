import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import App from '../App';
import { apiService } from '../services/api';

// Mock the API service
vi.mock('../services/api', () => ({
  apiService: {
    detectGroups: vi.fn(),
    analyzePredictions: vi.fn(),
    analyzePredictionsAsJson: vi.fn()
  }
}));

const mockFile = new File(['test content'], 'predictions.json', { type: 'application/json' });

const mockGroupInfo = {
  availableGroups: ['gender', 'age'],
  totalRecords: 166
};

const mockGenderCsvData = {
  headers: ['day_pt', 'prediction', 'prediction_confidence', 'male', 'female', 'non_binary_gender_expansive', 'model_version', 'user_id'],
  rows: [
    ['2024-01-01', 'male', '0.85', '0.85', '0.10', '0.05', '1234567890', 'user1'],
    ['2024-01-02', 'female', '0.75', '0.20', '0.75', '0.05', '1234567890', 'user2']
  ],
  filename: 'gender.csv',
  totalRecords: 2
};

const mockAgeCsvData = {
  headers: ['day_pt', 'prediction', 'prediction_confidence', '13-17', '18-24', '25-34', '35+', 'model_version', 'user_id'],
  rows: [
    ['2024-01-01', '25-34', '0.70', '0.05', '0.15', '0.70', '0.10', '1234567890', 'user1'],
    ['2024-01-02', '35+', '0.80', '0.02', '0.08', '0.10', '0.80', '1234567890', 'user2']
  ],
  filename: 'age.csv',
  totalRecords: 2
};

describe('App Integration Tests - Caching and Navigation', () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    
    // Setup default mocks
    const mockDetectGroups = vi.mocked(apiService.detectGroups);
    mockDetectGroups.mockResolvedValue({
      success: true,
      body: mockGroupInfo,
      code: 200,
      messages: []
    });
  });

  describe('Full Workflow with Caching', () => {
    it('should complete full workflow with caching functionality', async () => {
      const mockAnalyzePredictionsAsJson = vi.mocked(apiService.analyzePredictionsAsJson);
      mockAnalyzePredictionsAsJson
        .mockResolvedValueOnce({
          success: true,
          body: mockGenderCsvData,
          code: 200,
          messages: []
        })
        .mockResolvedValueOnce({
          success: true,
          body: mockAgeCsvData,
          code: 200,
          messages: []
        });

      render(<App />);

      // Step 1: Upload file
      expect(screen.getByText('Upload Prediction Data')).toBeInTheDocument();
      
      const fileInput = screen.getByTestId('file-input');
      fireEvent.change(fileInput, { target: { files: [mockFile] } });

      // Wait for group selection
      await waitFor(() => {
        expect(screen.getByText('Select Prediction Group')).toBeInTheDocument();
      });

      expect(screen.getByText('Found 166 records with the following prediction groups:')).toBeInTheDocument();
      expect(screen.getByText('Analyze gender predictions')).toBeInTheDocument();
      expect(screen.getByText('Analyze age predictions')).toBeInTheDocument();

      // Step 2: Select gender group
      const genderButton = screen.getByText('Analyze gender predictions');
      fireEvent.click(genderButton);

      // Wait for processing and completion
      await waitFor(() => {
        expect(screen.getByText('Analysis Complete!')).toBeInTheDocument();
      });

      expect(screen.getByText('Successfully processed gender predictions from predictions.json')).toBeInTheDocument();
      expect(screen.getByText('📥 Download CSV')).toBeInTheDocument();
      expect(screen.getByText('← Back to Group Selection')).toBeInTheDocument();

      // Verify API was called once
      expect(mockAnalyzePredictionsAsJson).toHaveBeenCalledTimes(1);
      expect(mockAnalyzePredictionsAsJson).toHaveBeenCalledWith('gender', mockFile, expect.any(Function));

      // Step 3: Go back to group selection
      const backButton = screen.getByText('← Back to Group Selection');
      fireEvent.click(backButton);

      await waitFor(() => {
        expect(screen.getByText('Select Prediction Group')).toBeInTheDocument();
      });

      // Step 4: Select age group
      const ageButton = screen.getByText('Analyze age predictions');
      fireEvent.click(ageButton);

      await waitFor(() => {
        expect(screen.getByText('Successfully processed age predictions from predictions.json')).toBeInTheDocument();
      });

      // Verify API was called for age
      expect(mockAnalyzePredictionsAsJson).toHaveBeenCalledTimes(2);
      expect(mockAnalyzePredictionsAsJson).toHaveBeenCalledWith('age', mockFile, expect.any(Function));

      // Step 5: Go back and select gender again (should use cache)
      const backButton2 = screen.getByText('← Back to Group Selection');
      fireEvent.click(backButton2);

      await waitFor(() => {
        expect(screen.getByText('Select Prediction Group')).toBeInTheDocument();
      });

      const genderButton2 = screen.getByText('Analyze gender predictions');
      fireEvent.click(genderButton2);

      await waitFor(() => {
        expect(screen.getByText('Successfully processed gender predictions from predictions.json')).toBeInTheDocument();
      });

      // Should still only have 2 API calls (cached result used)
      expect(mockAnalyzePredictionsAsJson).toHaveBeenCalledTimes(2);
    });

    it('should reset cache when starting over', async () => {
      const mockAnalyzePredictionsAsJson = vi.mocked(apiService.analyzePredictionsAsJson);
      mockAnalyzePredictionsAsJson.mockResolvedValue({
        success: true,
        body: mockGenderCsvData,
        code: 200,
        messages: []
      });

      render(<App />);

      // Complete first workflow
      const fileInput = screen.getByTestId('file-input');
      fireEvent.change(fileInput, { target: { files: [mockFile] } });

      await waitFor(() => {
        expect(screen.getByText('Analyze gender predictions')).toBeInTheDocument();
      });

      const genderButton = screen.getByText('Analyze gender predictions');
      fireEvent.click(genderButton);

      await waitFor(() => {
        expect(screen.getByText('Analysis Complete!')).toBeInTheDocument();
      });

      expect(mockAnalyzePredictionsAsJson).toHaveBeenCalledTimes(1);

      // Reset the app
      const resetButton = screen.getByText('🔄 Analyze Another File');
      fireEvent.click(resetButton);

      await waitFor(() => {
        expect(screen.getByText('Upload Prediction Data')).toBeInTheDocument();
      });

      // Upload file again and select same group
      const fileInput2 = screen.getByTestId('file-input');
      fireEvent.change(fileInput2, { target: { files: [mockFile] } });

      await waitFor(() => {
        expect(screen.getByText('Analyze gender predictions')).toBeInTheDocument();
      });

      const genderButton2 = screen.getByText('Analyze gender predictions');
      fireEvent.click(genderButton2);

      await waitFor(() => {
        expect(screen.getByText('Analysis Complete!')).toBeInTheDocument();
      });

      // Should have made a new API call (cache was cleared)
      expect(mockAnalyzePredictionsAsJson).toHaveBeenCalledTimes(2);
    });
  });

  describe('Data Visualization Integration', () => {
    it('should integrate data pane with full workflow', async () => {
      const mockAnalyzePredictionsAsJson = vi.mocked(apiService.analyzePredictionsAsJson);
      mockAnalyzePredictionsAsJson.mockResolvedValue({
        success: true,
        body: mockGenderCsvData,
        code: 200,
        messages: []
      });

      render(<App />);

      // Complete workflow to get to data pane
      const fileInput = screen.getByTestId('file-input');
      fireEvent.change(fileInput, { target: { files: [mockFile] } });

      await waitFor(() => {
        expect(screen.getByText('Analyze gender predictions')).toBeInTheDocument();
      });

      const genderButton = screen.getByText('Analyze gender predictions');
      fireEvent.click(genderButton);

      await waitFor(() => {
        expect(screen.getByText('Analysis Complete!')).toBeInTheDocument();
      });

      // Check data pane is present but collapsed
      expect(screen.getByText(/▶ View gender Data/)).toBeInTheDocument();
      expect(screen.getByText('(predictions.json)')).toBeInTheDocument();

      // Expand data pane
      const expandButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(expandButton);

      // Should show table controls
      expect(screen.getByText('📋 Table')).toBeInTheDocument();
      expect(screen.getByText('📊 Chart')).toBeInTheDocument();

      // Should show table by default
      expect(screen.getByText('2 records')).toBeInTheDocument();
      expect(screen.getByText('6 columns (user_id, model_version hidden)')).toBeInTheDocument();

      // Switch to chart view
      const chartButton = screen.getByText('📊 Chart');
      fireEvent.click(chartButton);

      expect(screen.getByText('2 data points')).toBeInTheDocument();
      expect(screen.getByText('Simple stacked bar chart - Probability distribution over time')).toBeInTheDocument();
    });

    it('should preserve data pane state when navigating back', async () => {
      const mockAnalyzePredictionsAsJson = vi.mocked(apiService.analyzePredictionsAsJson);
      mockAnalyzePredictionsAsJson.mockResolvedValue({
        success: true,
        body: mockGenderCsvData,
        code: 200,
        messages: []
      });

      render(<App />);

      // Complete workflow
      const fileInput = screen.getByTestId('file-input');
      fireEvent.change(fileInput, { target: { files: [mockFile] } });

      await waitFor(() => {
        expect(screen.getByText('Analyze gender predictions')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('Analyze gender predictions'));

      await waitFor(() => {
        expect(screen.getByText('Analysis Complete!')).toBeInTheDocument();
      });

      // Expand and switch to chart
      fireEvent.click(screen.getByText(/▶ View gender Data/));
      fireEvent.click(screen.getByText('📊 Chart'));

      expect(screen.getByText('2 data points')).toBeInTheDocument();

      // Go back to group selection
      fireEvent.click(screen.getByText('← Back to Group Selection'));

      await waitFor(() => {
        expect(screen.getByText('Select Prediction Group')).toBeInTheDocument();
      });

      // Select same group again (from cache)
      fireEvent.click(screen.getByText('Analyze gender predictions'));

      await waitFor(() => {
        expect(screen.getByText('Analysis Complete!')).toBeInTheDocument();
      });

      // Data pane should be collapsed again (fresh view)
      expect(screen.getByText(/▶ View gender Data/)).toBeInTheDocument();
      expect(screen.queryByText('2 data points')).not.toBeInTheDocument();
    });
  });

  describe('Error Handling Integration', () => {
    it('should handle API errors gracefully in full workflow', async () => {
      const mockAnalyzePredictionsAsJson = vi.mocked(apiService.analyzePredictionsAsJson);
      mockAnalyzePredictionsAsJson.mockRejectedValue(new Error('API Error'));

      render(<App />);

      const fileInput = screen.getByTestId('file-input');
      fireEvent.change(fileInput, { target: { files: [mockFile] } });

      await waitFor(() => {
        expect(screen.getByText('Analyze gender predictions')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('Analyze gender predictions'));

      // Should show error and return to group selection
      await waitFor(() => {
        expect(screen.getByText('Select Prediction Group')).toBeInTheDocument();
      });

      // Error should be displayed
      await waitFor(() => {
        expect(screen.getByText('Failed to analyze predictions. Please try again.')).toBeInTheDocument();
      });
    });
  });
});