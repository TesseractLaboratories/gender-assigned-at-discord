import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { DataPane } from '../DataPane';
import { createMockGenderCsvData, createMockAgeCsvData, createEmptyCsvData } from '../../utils/testHelpers';

describe('DataPane Chart Functionality', () => {
  beforeEach(() => {
    cleanup();
  });

  describe('Chart Data Processing', () => {
    it('should render chart view for gender data', () => {
      const mockCsvData = createMockGenderCsvData();
      
      render(
        <DataPane 
          csvData={mockCsvData}
          selectedGroup="gender"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(toggleButton);
      
      const chartButton = screen.getByText('📊 Chart');
      fireEvent.click(chartButton);
      
      // Check for chart info
      expect(screen.getByText(/3 data points/)).toBeInTheDocument();
      expect(screen.getByText(/Probability distribution over time/)).toBeInTheDocument();
    });

    it('should render chart view for age data', () => {
      const mockCsvData = createMockAgeCsvData();
      
      render(
        <DataPane 
          csvData={mockCsvData}
          selectedGroup="age"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View age Data/);
      fireEvent.click(toggleButton);
      
      const chartButton = screen.getByText('📊 Chart');
      fireEvent.click(chartButton);
      
      expect(screen.getByText(/3 data points/)).toBeInTheDocument();
      expect(screen.getByText(/Probability distribution over time/)).toBeInTheDocument();
    });

    it('should handle empty data gracefully in chart view', () => {
      const mockCsvData = createEmptyCsvData();
      
      render(
        <DataPane 
          csvData={mockCsvData}
          selectedGroup="gender"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(toggleButton);
      
      const chartButton = screen.getByText('📊 Chart');
      fireEvent.click(chartButton);
      
      expect(screen.getByText(/📊 No data available for chart visualization/)).toBeInTheDocument();
    });

    it('should switch between table and chart views', () => {
      const mockCsvData = createMockGenderCsvData();
      
      const { container } = render(
        <DataPane 
          csvData={mockCsvData}
          selectedGroup="gender"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(toggleButton);
      
      // Start in table view
      expect(container.querySelector('.data-pane__table')).toBeInTheDocument();
      expect(screen.getByText('3 records')).toBeInTheDocument();
      
      // Switch to chart view
      const chartButton = screen.getByText('📊 Chart');
      fireEvent.click(chartButton);
      
      expect(screen.getByText(/3 data points/)).toBeInTheDocument();
      expect(container.querySelector('.data-pane__table')).not.toBeInTheDocument();
      
      // Switch back to table view
      const tableButton = screen.getByText('📋 Table');
      fireEvent.click(tableButton);
      
      expect(container.querySelector('.data-pane__table')).toBeInTheDocument();
      expect(screen.queryByText(/data points/)).not.toBeInTheDocument();
    });
  });

  describe('Column Name Formatting for Charts', () => {
    it('should format gender column names correctly', () => {
      const mockCsvData = createMockGenderCsvData();
      
      render(
        <DataPane 
          csvData={mockCsvData}
          selectedGroup="gender"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(toggleButton);
      
      // Check table view has correct formatting
      expect(screen.getAllByText('male')).toHaveLength(2); // Header and cell value
      expect(screen.getAllByText('female')).toHaveLength(2); // Header and cell value
      expect(screen.getAllByText('non_binary_gender_expansive')).toHaveLength(2); // Header and cell value
    });

    it('should format age range column names correctly', () => {
      const mockCsvData = createMockAgeCsvData();
      
      render(
        <DataPane 
          csvData={mockCsvData}
          selectedGroup="age"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View age Data/);
      fireEvent.click(toggleButton);
      
      // Check that age ranges are properly formatted in headers
      expect(screen.getAllByText('13-17')).toHaveLength(1); // Just header, no data for this age in mock
      expect(screen.getAllByText('18-24')).toHaveLength(2); // Header and one prediction value
      expect(screen.getAllByText('25-34')).toHaveLength(2); // Header and one prediction value  
      expect(screen.getAllByText('35+')).toHaveLength(2); // Header and one prediction value
    });
  });

  describe('Percentage Formatting', () => {
    it('should format probability values as percentages in table view', () => {
      const mockCsvData = createMockGenderCsvData();
      
      render(
        <DataPane 
          csvData={mockCsvData}
          selectedGroup="gender"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(toggleButton);
      
      // Check for percentage formatting (0.85 -> 85.00%)
      // Note: prediction_confidence is not formatted as percentage (shows as 0.85)
      expect(screen.getAllByText('85.00%')).toHaveLength(1); // male probability only
      expect(screen.getAllByText('75.00%')).toHaveLength(1); // female probability only
      expect(screen.getAllByText('10.00%')).toHaveLength(2); // male and female probabilities in different rows
      
      // prediction_confidence column shows as decimal
      expect(screen.getByText('0.85')).toBeInTheDocument(); // prediction_confidence value
      expect(screen.getByText('0.75')).toBeInTheDocument(); // prediction_confidence value
    });

    it('should preserve non-percentage columns without formatting', () => {
      const mockCsvData = createMockGenderCsvData();
      
      render(
        <DataPane 
          csvData={mockCsvData}
          selectedGroup="gender"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(toggleButton);
      
      // Check that non-percentage columns are not formatted
      expect(screen.getByText('2024-01-01')).toBeInTheDocument();
      expect(screen.getAllByText('male')).toHaveLength(2); // Header and cell
      // Note: user1 and 1234567890 are hidden in simple mode (default)
      expect(screen.queryByText('user1')).not.toBeInTheDocument(); // Hidden in simple mode
      expect(screen.queryByText('1234567890')).not.toBeInTheDocument(); // Hidden in simple mode
    });
  });

  describe('Chart Data Preparation', () => {
    it('should correctly identify probability columns for gender data', () => {
      const mockCsvData = createMockGenderCsvData();
      
      render(
        <DataPane 
          csvData={mockCsvData}
          selectedGroup="gender"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(toggleButton);
      
      const chartButton = screen.getByText('📊 Chart');
      fireEvent.click(chartButton);
      
      // Chart should show data for gender probability columns
      expect(screen.getByText(/3 data points/)).toBeInTheDocument();
    });

    it('should correctly identify probability columns for age data', () => {
      const mockCsvData = createMockAgeCsvData();
      
      render(
        <DataPane 
          csvData={mockCsvData}
          selectedGroup="age"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View age Data/);
      fireEvent.click(toggleButton);
      
      const chartButton = screen.getByText('📊 Chart');
      fireEvent.click(chartButton);
      
      // Chart should show data for age probability columns
      expect(screen.getByText(/3 data points/)).toBeInTheDocument();
    });
  });

  describe('Advanced Mode Chart Features', () => {
    it('should show advanced chart features when advanced mode is enabled', () => {
      const mockCsvData = createMockGenderCsvData();
      
      render(
        <DataPane 
          csvData={mockCsvData}
          selectedGroup="gender"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(toggleButton);
      
      // Enable advanced mode
      const advancedCheckbox = screen.getByLabelText(/Advanced data mode/);
      fireEvent.click(advancedCheckbox);
      
      const chartButton = screen.getByText('📊 Chart');
      fireEvent.click(chartButton);
      
      // Advanced mode chart should show enhanced description
      expect(screen.getByText(/Advanced stacked area chart with prediction confidence overlay/)).toBeInTheDocument();
    });

    it('should show simple chart in default mode', () => {
      const mockCsvData = createMockGenderCsvData();
      
      render(
        <DataPane 
          csvData={mockCsvData}
          selectedGroup="gender"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(toggleButton);
      
      const chartButton = screen.getByText('📊 Chart');
      fireEvent.click(chartButton);
      
      // Simple mode chart should show basic description
      expect(screen.getByText(/Simple stacked bar chart - Probability distribution over time/)).toBeInTheDocument();
    });
  });

  describe('View Mode State Management', () => {
    it('should maintain view mode state when toggling expanded', () => {
      const mockCsvData = createMockGenderCsvData();
      
      render(
        <DataPane 
          csvData={mockCsvData}
          selectedGroup="gender"
          fileName="test.json"
        />
      );
      
      // Expand the pane
      const toggleButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(toggleButton);
      
      // Switch to chart view
      const chartButton = screen.getByText('📊 Chart');
      fireEvent.click(chartButton);
      
      expect(screen.getByText(/3 data points/)).toBeInTheDocument();
      
      // Collapse the pane
      const collapseButton = screen.getByText(/▼ View gender Data/);
      fireEvent.click(collapseButton);
      
      // Re-expand the pane
      const expandButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(expandButton);
      
      // Should still be in chart view
      expect(screen.getByText(/3 data points/)).toBeInTheDocument();
    });

    it('should show export chart button only when in chart view', () => {
      const mockCsvData = createMockGenderCsvData();
      
      render(
        <DataPane 
          csvData={mockCsvData}
          selectedGroup="gender"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(toggleButton);
      
      // In table view - export chart button should not be present
      expect(screen.queryByText('📷 Export Chart')).not.toBeInTheDocument();
      
      // Switch to chart view
      const chartButton = screen.getByText('📊 Chart');
      fireEvent.click(chartButton);
      
      // Export button should now be available
      expect(screen.getByText('📷 Export Chart')).toBeInTheDocument();
    });
  });
});