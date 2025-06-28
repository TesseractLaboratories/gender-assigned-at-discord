import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { DataPane } from '../DataPane';

const mockCsvContent = `day_pt,prediction,prediction_confidence,prob_male,prob_female,model_version,user_id
2024-01-01,male,0.85,0.85,0.15,1234567890,user1
2024-01-02,female,0.75,0.25,0.75,1234567890,user2
2024-01-03,male,0.90,0.90,0.10,1234567890,user3`;

describe('DataPane Component', () => {
  beforeEach(() => {
    cleanup();
  });

  it('renders collapsed by default', () => {
    render(
      <DataPane 
        csvContent={mockCsvContent}
        selectedGroup="gender"
        fileName="test.json"
      />
    );
    
    expect(screen.getByText(/▶ View gender Data/)).toBeInTheDocument();
    expect(screen.queryByText(/Table/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Chart/)).not.toBeInTheDocument();
  });

  it('shows filename in toggle button', () => {
    render(
      <DataPane 
        csvContent={mockCsvContent}
        selectedGroup="gender"
        fileName="test.json"
      />
    );
    
    expect(screen.getByText('(test.json)')).toBeInTheDocument();
  });

  it('expands and shows controls when clicked', () => {
    render(
      <DataPane 
        csvContent={mockCsvContent}
        selectedGroup="gender"
        fileName="test.json"
      />
    );
    
    const toggleButton = screen.getByText(/▶ View gender Data/);
    fireEvent.click(toggleButton);
    
    expect(screen.getByText(/▼ View gender Data/)).toBeInTheDocument();
    expect(screen.getByText('📋 Table')).toBeInTheDocument();
    expect(screen.getByText('📊 Chart')).toBeInTheDocument();
  });

  it('renders table view by default when expanded', () => {
    const { container } = render(
      <DataPane 
        csvContent={mockCsvContent}
        selectedGroup="gender"
        fileName="test.json"
      />
    );
    
    const toggleButton = screen.getByText(/▶ View gender Data/);
    fireEvent.click(toggleButton);
    
    // Check for table headers
    expect(screen.getByText('day_pt')).toBeInTheDocument();
    expect(screen.getByText('prediction')).toBeInTheDocument();
    expect(screen.getByText('prediction_confidence')).toBeInTheDocument();
    
    // Check that table exists and has data
    const table = container.querySelector('.data-pane__table');
    expect(table).toBeInTheDocument();
    
    // Check for specific table data that should be unique
    expect(screen.getByText('2024-01-01')).toBeInTheDocument();
    expect(screen.getByText('2024-01-02')).toBeInTheDocument();
    // user1 and user2 are hidden in simple mode (default), so check for prediction values instead
    expect(screen.getAllByText('male')).toHaveLength(2); // Header and cell value
    expect(screen.getByText('female')).toBeInTheDocument();
  });

  it('shows record count and column count', () => {
    render(
      <DataPane 
        csvContent={mockCsvContent}
        selectedGroup="gender"
        fileName="test.json"
      />
    );
    
    const toggleButton = screen.getByText(/▶ View gender Data/);
    fireEvent.click(toggleButton);
    
    expect(screen.getByText('3 records')).toBeInTheDocument();
    expect(screen.getByText('5 columns (user_id, model_version hidden)')).toBeInTheDocument();
  });

  it('switches to chart view when chart button clicked', () => {
    render(
      <DataPane 
        csvContent={mockCsvContent}
        selectedGroup="gender"
        fileName="test.json"
      />
    );
    
    const toggleButton = screen.getByText(/▶ View gender Data/);
    fireEvent.click(toggleButton);
    
    const chartButton = screen.getByText('📊 Chart');
    fireEvent.click(chartButton);
    
    // Check for chart container and info
    expect(screen.getByText(/data points/)).toBeInTheDocument();
    expect(screen.getByText(/Probability distribution over time/)).toBeInTheDocument();
  });

  it('handles empty CSV content gracefully', () => {
    render(
      <DataPane 
        csvContent=""
        selectedGroup="gender"
        fileName="test.json"
      />
    );
    
    const toggleButton = screen.getByText(/▶ View gender Data/);
    fireEvent.click(toggleButton);
    
    expect(screen.getByText('No data available')).toBeInTheDocument();
  });

  it('uses lazy rendering - content not processed until opened', () => {
    const { container } = render(
      <DataPane 
        csvContent={mockCsvContent}
        selectedGroup="gender"
        fileName="test.json"
      />
    );
    
    // Table should not be rendered when collapsed
    expect(container.querySelector('.data-pane__table')).not.toBeInTheDocument();
    
    const toggleButton = screen.getByText(/▶ View gender Data/);
    fireEvent.click(toggleButton);
    
    // Table should now be rendered
    expect(container.querySelector('.data-pane__table')).toBeInTheDocument();
  });

  it('shows advanced mode checkbox and toggles column visibility', () => {
    render(
      <DataPane 
        csvContent={mockCsvContent}
        selectedGroup="gender"
        fileName="test.json"
      />
    );
    
    // Advanced checkbox should be visible even when collapsed
    const advancedCheckbox = screen.getByRole('checkbox') as HTMLInputElement;
    expect(advancedCheckbox).toBeInTheDocument();
    expect(advancedCheckbox.checked).toBe(false);
    
    // Check tooltip is present on info icon
    const infoIcon = document.querySelector('.data-pane__info-icon');
    expect(infoIcon).toBeInTheDocument();
    expect(infoIcon).toHaveTextContent('ℹ️');
    expect(infoIcon).toHaveAttribute('title');
    // Verify the title contains the key content
    expect(infoIcon?.getAttribute('title')).toContain('Advanced mode displays additional chart information');
    
    // Expand the pane
    const toggleButton = screen.getByText(/▶ View gender Data/);
    fireEvent.click(toggleButton);
    
    // In simple mode, should show 5 columns (user_id and model_version hidden)
    expect(screen.getByText('5 columns (user_id, model_version hidden)')).toBeInTheDocument();
    expect(screen.queryByText('user1')).not.toBeInTheDocument();
    
    // Toggle advanced mode
    fireEvent.click(advancedCheckbox);
    expect(advancedCheckbox.checked).toBe(true);
    
    // In advanced mode, should show all 7 columns
    expect(screen.getByText('7 columns')).toBeInTheDocument();
    expect(screen.getByText('user1')).toBeInTheDocument();
    expect(screen.getByText('user2')).toBeInTheDocument();
  });
});