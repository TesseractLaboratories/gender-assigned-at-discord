import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { DataPane } from '../DataPane';

// Test data with different scenarios
const mockGenderCsvContent = `day_pt,prediction,prediction_confidence,male,female,non_binary_gender_expansive,model_version,user_id
2024-01-01,male,0.85,0.85,0.10,0.05,1234567890,user1
2024-01-02,female,0.75,0.20,0.75,0.05,1234567890,user2
2024-01-03,non_binary_gender_expansive,0.60,0.30,0.10,0.60,1234567890,user3`;

const mockAgeCsvContent = `day_pt,prediction,prediction_confidence,13-17,18-24,25-34,35+,model_version,user_id
2024-01-01,25-34,0.70,0.05,0.15,0.70,0.10,1234567890,user1
2024-01-02,35+,0.80,0.02,0.08,0.10,0.80,1234567890,user2
2024-01-03,18-24,0.65,0.10,0.65,0.20,0.05,1234567890,user3`;

const mockEmptyCsvContent = '';

describe('DataPane Chart Functionality', () => {
  beforeEach(() => {
    cleanup();
  });

  describe('Chart Data Processing', () => {
    it('should render chart view for gender data', () => {
      render(
        <DataPane 
          csvContent={mockGenderCsvContent}
          selectedGroup="gender"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(toggleButton);
      
      const chartButton = screen.getByText('📊 Chart');
      fireEvent.click(chartButton);
      
      // Check for chart info
      expect(screen.getByText(/data points/)).toBeInTheDocument();
      expect(screen.getByText(/Probability distribution over time/)).toBeInTheDocument();
    });

    it('should render chart view for age data', () => {
      render(
        <DataPane 
          csvContent={mockAgeCsvContent}
          selectedGroup="age"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View age Data/);
      fireEvent.click(toggleButton);
      
      const chartButton = screen.getByText('📊 Chart');
      fireEvent.click(chartButton);
      
      expect(screen.getByText(/data points/)).toBeInTheDocument();
      expect(screen.getByText(/Probability distribution over time/)).toBeInTheDocument();
    });

    it('should handle empty data gracefully in chart view', () => {
      render(
        <DataPane 
          csvContent={mockEmptyCsvContent}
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
      const { container } = render(
        <DataPane 
          csvContent={mockGenderCsvContent}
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
      
      expect(screen.getByText(/data points/)).toBeInTheDocument();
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
      render(
        <DataPane 
          csvContent={mockGenderCsvContent}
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
      render(
        <DataPane 
          csvContent={mockAgeCsvContent}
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
      render(
        <DataPane 
          csvContent={mockGenderCsvContent}
          selectedGroup="gender"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(toggleButton);
      
      // Check for percentage formatting (0.85 -> 85.00%)
      expect(screen.getAllByText('85.00%')).toHaveLength(2); // prediction_confidence and male probability
      expect(screen.getAllByText('75.00%')).toHaveLength(2); // prediction_confidence and female probability
      expect(screen.getAllByText('10.00%')).toHaveLength(2); // male and female probabilities in different rows
    });

    it('should preserve non-percentage columns without formatting', () => {
      render(
        <DataPane 
          csvContent={mockGenderCsvContent}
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
      const { container } = render(
        <DataPane 
          csvContent={mockGenderCsvContent}
          selectedGroup="gender"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(toggleButton);
      
      const chartButton = screen.getByText('📊 Chart');
      fireEvent.click(chartButton);
      
      // Should show 3 data points
      expect(screen.getByText('3 data points')).toBeInTheDocument();
    });

    it('should correctly identify probability columns for age data', () => {
      render(
        <DataPane 
          csvContent={mockAgeCsvContent}
          selectedGroup="age"
          fileName="test.json"
        />
      );
      
      const toggleButton = screen.getByText(/▶ View age Data/);
      fireEvent.click(toggleButton);
      
      const chartButton = screen.getByText('📊 Chart');
      fireEvent.click(chartButton);
      
      // Should show 3 data points for age data
      expect(screen.getByText('3 data points')).toBeInTheDocument();
    });
  });

  describe('Lazy Rendering with Chart Views', () => {
    it('should not render chart components until pane is opened', () => {
      const { container } = render(
        <DataPane 
          csvContent={mockGenderCsvContent}
          selectedGroup="gender"
          fileName="test.json"
        />
      );
      
      // Chart should not be rendered when collapsed
      expect(container.querySelector('.data-pane__chart-container')).not.toBeInTheDocument();
      expect(screen.queryByText(/data points/)).not.toBeInTheDocument();
      
      // Open the pane
      const toggleButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(toggleButton);
      
      // Still should not show chart (starts in table view)
      expect(container.querySelector('.data-pane__chart-container')).not.toBeInTheDocument();
      
      // Switch to chart view
      const chartButton = screen.getByText('📊 Chart');
      fireEvent.click(chartButton);
      
      // Now chart should be rendered
      expect(container.querySelector('.data-pane__chart-container')).toBeInTheDocument();
      expect(screen.getByText(/data points/)).toBeInTheDocument();
    });
  });

  describe('View Mode State Management', () => {
    it('should maintain view mode state when toggling expanded', () => {
      render(
        <DataPane 
          csvContent={mockGenderCsvContent}
          selectedGroup="gender"
          fileName="test.json"
        />
      );
      
      // Open and switch to chart view
      const toggleButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(toggleButton);
      
      const chartButton = screen.getByText('📊 Chart');
      fireEvent.click(chartButton);
      
      expect(screen.getByText(/data points/)).toBeInTheDocument();
      
      // Collapse
      const collapseButton = screen.getByText(/▼ View gender Data/);
      fireEvent.click(collapseButton);
      
      // Re-expand
      const reopenButton = screen.getByText(/▶ View gender Data/);
      fireEvent.click(reopenButton);
      
      // Should still be in chart view
      expect(screen.getByText(/data points/)).toBeInTheDocument();
    });
  });
});