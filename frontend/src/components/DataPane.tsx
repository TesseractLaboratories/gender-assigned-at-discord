import React, { useState } from 'react';
import { Button } from './Button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart, Area, Line } from 'recharts';
import html2canvas from 'html2canvas';

interface DataPaneProps {
  csvContent: string;
  selectedGroup: string;
  fileName?: string;
}

// Collapsible data pane component for displaying CSV data and charts
// Uses lazy rendering - content is only processed when pane is first opened
export const DataPane: React.FC<DataPaneProps> = ({
  csvContent,
  selectedGroup,
  fileName
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [hasBeenOpened, setHasBeenOpened] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'chart'>('table');
  const [advancedMode, setAdvancedMode] = useState(false);

  // Handle expand/collapse with lazy initialization
  const handleToggleExpanded = () => {
    if (!isExpanded && !hasBeenOpened) {
      setHasBeenOpened(true);
    }
    setIsExpanded(!isExpanded);
  };

  // Parse CSV content when needed (lazy parsing)
  const parseCsvData = (): { headers: string[], rows: string[][] } => {
    if (!csvContent) return { headers: [], rows: [] };
    
    const lines = csvContent.trim().split('\n');
    if (lines.length === 0) return { headers: [], rows: [] };
    
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const rows = lines.slice(1).map(line => 
      line.split(',').map(cell => cell.trim().replace(/"/g, ''))
    );
    
    return { headers, rows };
  };

  // Check if a column should be displayed as percentage
  const isPercentageColumn = (header: string): boolean => {
    // Known non-percentage columns
    const knownColumns = new Set([
      'day_pt', 'prediction', 'model_version', 'user_id'
    ]);
    
    // If it's a known non-percentage column, return false
    if (knownColumns.has(header)) {
      return false;
    }
    
    // prediction_confidence is always a percentage
    if (header === 'prediction_confidence') {
      return true;
    }
    
    // Any other column that's not in the known set is likely a probability field
    // This includes gender categories (male, female, non_binary_gender_expansive)
    // and age categories (like "25-34", "35-44", etc.)
    return true;
  };

  // Format cell value based on column type
  const formatCellValue = (value: string, header: string): string => {
    if (!isPercentageColumn(header)) {
      return value;
    }
    
    const numericValue = parseFloat(value);
    if (isNaN(numericValue)) {
      return value; // Return original if not a number
    }
    
    // Sanity check: probability values should be <= 1
    // If > 1, it's probably already a percentage or not a probability
    if (numericValue > 1) {
      return value;
    }
    
    // Convert decimal to percentage (0.123456 -> 12.35%)
    return (numericValue * 100).toFixed(2) + '%';
  };

  // Get appropriate CSS class for cell alignment based on column type
  const getCellAlignmentClass = (header: string): string => {
    if (header === 'user_id') {
      return 'data-pane__cell--left-align';
    }
    // prediction should be centered like other data columns
    // Default to center alignment for dates, percentages, predictions, etc.
    return '';
  };

  // Format column names for display (handle age ranges and special cases)
  const formatColumnName = (column: string): string => {
    // Handle specific case for gender expansive
    if (column === 'non_binary_gender_expansive') {
      return 'non-binary gender expansive';
    }
    
    // Handle age ranges: convert number_number to number-number
    if (column.match(/^\d+_\d+$/)) {
      return column.replace('_', '-');
    }
    
    // Handle age over: 35_over becomes 35+
    if (column === '35_over') {
      return '35+';
    }
    
    // For everything else, replace underscores with spaces
    return column.replace(/_/g, ' ');
  };

  // Prepare data for chart visualization
  const prepareChartData = () => {
    const { headers, rows } = parseCsvData();
    
    if (headers.length === 0 || rows.length === 0) {
      return [];
    }

    // Find indices of relevant columns
    const dayPtIndex = headers.indexOf('day_pt');
    const predictionConfidenceIndex = headers.indexOf('prediction_confidence');
    const predictionIndex = headers.indexOf('prediction');
    
    // Find all probability columns (excluding non-probability columns)
    const knownColumns = new Set(['day_pt', 'prediction', 'model_version', 'user_id', 'prediction_confidence']);
    const probabilityColumns = headers.filter(header => !knownColumns.has(header));
    
    return rows.map(row => {
      const dataPoint: Record<string, string | number> = {
        date: row[dayPtIndex] || '',
        prediction_confidence: predictionConfidenceIndex >= 0 ? parseFloat(row[predictionConfidenceIndex]) * 100 : 0,
        prediction: predictionIndex >= 0 ? row[predictionIndex] : ''
      };
      
      // Add probability values as percentages (multiply by 100 for 0-100 scale)
      probabilityColumns.forEach(probCol => {
        const colIndex = headers.indexOf(probCol);
        if (colIndex >= 0) {
          const value = parseFloat(row[colIndex]);
          if (!isNaN(value)) {
            dataPoint[probCol] = value * 100; // Convert to percentage for 0-100 scale
          }
        }
      });
      
      // Calculate prediction step line position (fixed discrete positions)
      const prediction = typeof dataPoint.prediction === 'string' ? dataPoint.prediction.trim() : String(dataPoint.prediction);
      
      // Map prediction categories to fixed Y-positions (0 to number of categories)
      const categoryIndex = probabilityColumns.indexOf(prediction);
      
      if (categoryIndex >= 0) {
        dataPoint.prediction_step_position = categoryIndex;
      } else {
        // Fallback: find the category with highest probability value
        // This handles cases where prediction value doesn't exactly match column names
        let maxProbability = -1;
        let maxIndex = 0;
        probabilityColumns.forEach((col, index) => {
          const probValue = dataPoint[col];
          const numericValue = typeof probValue === 'number' ? probValue : 0;
          if (numericValue > maxProbability) {
            maxProbability = numericValue;
            maxIndex = index;
          }
        });
        dataPoint.prediction_step_position = maxIndex;
      }
      
      return dataPoint;
    });
  };

  const renderTableView = () => {
    const { headers, rows } = parseCsvData();
    
    if (headers.length === 0) {
      return <div className="data-pane__empty">No data available</div>;
    }

    // Filter headers and corresponding column data based on advanced mode
    const shouldShowColumn = (header: string): boolean => {
      if (advancedMode) {
        return true; // Show all columns in advanced mode
      }
      // Hide user_id and model_version in simple mode
      return header !== 'user_id' && header !== 'model_version';
    };

    const filteredHeaders = headers.filter(shouldShowColumn);
    const headerIndexMap = headers.map((header, index) => ({ header, originalIndex: index }))
                                  .filter(({ header }) => shouldShowColumn(header));

    return (
      <div className="data-pane__table-container">
        <div className="data-pane__table-info">
          <span>{rows.length} records</span>
          <span>{filteredHeaders.length} columns{!advancedMode ? ' (user_id, model_version hidden)' : ''}</span>
          <span style={{ fontStyle: 'italic', color: 'var(--color-primary-light)' }}>
            📅 All dates shown at midnight UTC
          </span>
        </div>
        <div className="data-pane__table-scroll">
          <table className="data-pane__table">
            <thead>
              <tr>
                {filteredHeaders.map((header, index) => (
                  <th key={index} className="data-pane__table-header">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={rowIndex} className="data-pane__row">
                  {headerIndexMap.map(({ header, originalIndex }, cellIndex) => {
                    const cell = row[originalIndex];
                    const alignmentClass = getCellAlignmentClass(header);
                    const cellClass = `data-pane__cell ${alignmentClass}`.trim();
                    
                    return (
                      <td key={cellIndex} className={cellClass}>
                        {formatCellValue(cell, header)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // Export chart as PNG using html2canvas - much simpler and more reliable
  const exportChartAsPNG = async () => {
    try {
      // Find the chart container that holds everything
      const chartContainer = document.querySelector('.data-pane__chart-container');
      if (!chartContainer) {
        console.error('Chart container not found');
        return;
      }

      // Use html2canvas to capture the entire chart container
      const canvas = await html2canvas(chartContainer as HTMLElement, {
        useCORS: true,
        allowTaint: true
      });

      // Convert canvas to blob and download
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${selectedGroup}-chart.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        }
      }, 'image/png');
    } catch (error) {
      console.error('Error exporting chart:', error);
    }
  };

  const renderChartView = () => {
    const chartData = prepareChartData();
    
    if (chartData.length === 0) {
      return (
        <div className="data-pane__chart-container">
          <div className="data-pane__chart-placeholder">
            📊 No data available for chart visualization
          </div>
        </div>
      );
    }

    // Get probability columns for the chart
    const { headers } = parseCsvData();
    const knownColumns = new Set(['day_pt', 'prediction', 'model_version', 'user_id', 'prediction_confidence']);
    const probabilityColumns = headers.filter(header => !knownColumns.has(header));

    // Define colors for different probability categories
    const colors = {
      male: '#4CAF50',           // Green
      female: '#F44336',         // Red  
      non_binary_gender_expansive: '#2196F3'  // Blue
    };

    // Advanced stacked area chart with overlay lines
    if (advancedMode) {
      return (
        <div className="data-pane__chart-container">
          <div className="data-pane__chart-info">
            <span>{chartData.length} data points</span>
            <span>Advanced stacked area chart with prediction confidence overlay</span>
          </div>
          <div style={{ width: '100%', height: '400px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={chartData}
                margin={{
                  top: 20,
                  right: 30,
                  left: 20,
                  bottom: 60
                }}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis 
                  dataKey="date" 
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  tick={{ fontSize: 12 }}
                />
                <YAxis 
                  yAxisId="percentage"
                  domain={[0, 100]}
                  type="number"
                  tick={{ fontSize: 12 }}
                  label={{ value: 'Probability (%)', angle: -90, position: 'insideLeft' }}
                  tickFormatter={(value) => `${Math.round(value)}%`}
                  ticks={[0, 20, 40, 60, 80, 100]}
                />
                <YAxis 
                  yAxisId="prediction"
                  orientation="right"
                  domain={[0, probabilityColumns.length - 1]}
                  type="number"
                  tick={{ fontSize: 12 }}
                  label={{ value: 'Prediction', angle: 90, position: 'insideRight' }}
                  tickFormatter={(value) => {
                    const index = Math.round(value);
                    return probabilityColumns[index] ? formatColumnName(probabilityColumns[index]) : '';
                  }}
                  ticks={probabilityColumns.map((_, index) => index)}
                />
                <Tooltip 
                  formatter={(value: number, name: string) => {
                    if (name === 'Prediction Confidence') {
                      return [`${value.toFixed(1)}%`, 'Prediction Confidence'];
                    }
                    if (name === 'Predicted Category') {
                      // Get the category name from the probabilityColumns array using the index
                      const index = Math.round(value);
                      const categoryName = probabilityColumns[index] || 'Unknown';
                      return [formatColumnName(categoryName), 'Predicted Category'];
                    }
                    return [`${value.toFixed(1)}%`, formatColumnName(name)];
                  }}
                  labelFormatter={(label: string) => `Date: ${label}`}
                  contentStyle={{
                    backgroundColor: '#e8eaed',
                    border: '1px solid #7f8c8d',
                    borderRadius: '6px'
                  }}
                />
                <Legend 
                  wrapperStyle={{
                    textShadow: '0 1px 2px rgba(0, 0, 0, 0.4)',
                    fontWeight: '500'
                  }}
                />
                
                {/* Stacked area charts for probability distributions */}
                {probabilityColumns.map((column, index) => (
                  <Area
                    key={column}
                    yAxisId="percentage"
                    type="monotone"
                    dataKey={column}
                    stackId="probability"
                    fill={colors[column as keyof typeof colors] || `hsl(${index * 137.5}, 70%, 50%)`}
                    fillOpacity={0.7}
                    stroke={colors[column as keyof typeof colors] || `hsl(${index * 137.5}, 70%, 40%)`}
                    strokeWidth={1}
                    name={formatColumnName(column)}
                  />
                ))}
                
                {/* Prediction confidence overlay line */}
                <Line
                  yAxisId="percentage"
                  type="monotone"
                  dataKey="prediction_confidence"
                  stroke="#666666"
                  strokeWidth={3}
                  strokeDasharray="5 5"
                  dot={{ fill: '#666666', stroke: '#666666', strokeWidth: 2, r: 4 }}
                  name="Prediction Confidence"
                />
                
                {/* Prediction step line overlay */}
                <Line
                  yAxisId="prediction"
                  type="step"
                  dataKey="prediction_step_position"
                  stroke="#000000"
                  strokeWidth={2}
                  dot={false}
                  name="Predicted Category"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      );
    }

    // Simple stacked bar chart
    return (
      <div className="data-pane__chart-container">
        <div className="data-pane__chart-info">
          <span>{chartData.length} data points</span>
          <span>Simple stacked bar chart - Probability distribution over time</span>
        </div>
        <div style={{ width: '100%', height: '400px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{
                top: 20,
                right: 30,
                left: 20,
                bottom: 60
              }}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis 
                dataKey="date" 
                angle={-45}
                textAnchor="end"
                height={80}
                tick={{ fontSize: 12 }}
              />
              <YAxis 
                domain={[0, 100]}
                type="number"
                tick={{ fontSize: 12 }}
                label={{ value: 'Probability (%)', angle: -90, position: 'insideLeft' }}
                tickFormatter={(value) => `${Math.round(value)}%`}
                ticks={[0, 20, 40, 60, 80, 100]}
              />
              <Tooltip 
                formatter={(value: number, name: string) => [`${value.toFixed(1)}%`, name]}
                labelFormatter={(label: string) => `Date: ${label}`}
                contentStyle={{
                  backgroundColor: '#e8eaed',
                  border: '1px solid #7f8c8d',
                  borderRadius: '6px'
                }}
              />
              <Legend 
                wrapperStyle={{
                  textShadow: '0 1px 2px rgba(0, 0, 0, 0.4)',
                  fontWeight: '500'
                }}
              />
              
              {/* Render stacked bars for each probability column */}
              {probabilityColumns.map((column, index) => (
                <Bar
                  key={column}
                  dataKey={column}
                  stackId="probability"
                  fill={colors[column as keyof typeof colors] || `hsl(${index * 137.5}, 70%, 50%)`}
                  name={formatColumnName(column)}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  return (
    <div className="data-pane">
      {/* Collapsible header */}
      <div className="data-pane__header-section">
        <div className="data-pane__header-left">
          <Button
            variant="secondary"
            size="medium"
            onClick={handleToggleExpanded}
            className="data-pane__toggle"
          >
            {isExpanded ? '▼' : '▶'} View {selectedGroup} Data
            {fileName && <span className="data-pane__filename">({fileName})</span>}
          </Button>
        </div>
        
        <div className="data-pane__header-right">
          <label className="data-pane__advanced-toggle">
            <input
              type="checkbox"
              checked={advancedMode}
              onChange={(e) => setAdvancedMode(e.target.checked)}
              className="data-pane__advanced-checkbox"
            />
            Advanced data mode
            <span 
              className="data-pane__info-icon"
              title="Advanced mode displays additional chart information and a more advanced graph&#10;(all data is always included in CSV download)"
            >
              ℹ️
            </span>
          </label>
        </div>
        
        {isExpanded && hasBeenOpened && (
          <div className="data-pane__controls">
            <Button
              variant={viewMode === 'table' ? 'primary' : 'secondary'}
              size="small"
              onClick={() => setViewMode('table')}
            >
              📋 Table
            </Button>
            <Button
              variant={viewMode === 'chart' ? 'primary' : 'secondary'}
              size="small"
              onClick={() => setViewMode('chart')}
            >
              📊 Chart
            </Button>
            {viewMode === 'chart' && (
              <Button
                variant="secondary"
                size="small"
                onClick={exportChartAsPNG}
              >
                📷 Export Chart
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Collapsible content - only rendered after first open */}
      {isExpanded && hasBeenOpened && (
        <div className="data-pane__content">
          {viewMode === 'table' ? renderTableView() : renderChartView()}
        </div>
      )}
    </div>
  );
};