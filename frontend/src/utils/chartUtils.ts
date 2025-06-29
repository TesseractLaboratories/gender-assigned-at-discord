// Shared chart utilities and configurations
// Centralizes chart styling, colors, and formatting logic

// Chart color palette
export const CHART_COLORS = {
  male: '#4CAF50',           // Green
  female: '#F44336',         // Red  
  non_binary_gender_expansive: '#2196F3',  // Blue
  prediction_confidence: '#666666',
  prediction_line: '#000000'
} as const;

// Generate HSL color for unknown categories
export const generateColor = (index: number): string => {
  return `hsl(${index * 137.5}, 70%, 50%)`;
};

// Common chart margins
export const CHART_MARGINS = {
  top: 20,
  right: 30,
  left: 20,
  bottom: 60
} as const;

// Chart dimensions
export const CHART_DIMENSIONS = {
  height: 400,
  width: '100%'
} as const;

// Tooltip styling
export const TOOLTIP_STYLE = {
  backgroundColor: '#e8eaed',
  border: '1px solid #7f8c8d',
  borderRadius: '6px'
} as const;

// Legend styling
export const LEGEND_STYLE = {
  textShadow: '0 1px 2px rgba(0, 0, 0, 0.4)',
  fontWeight: '500'
} as const;

// Axis configuration
export const AXIS_CONFIG = {
  fontSize: 12,
  tickAngle: -45,
  height: 80,
  percentageTicks: [0, 20, 40, 60, 80, 100]
} as const;

// Known non-percentage columns
export const KNOWN_COLUMNS = new Set([
  'day_pt', 
  'prediction', 
  'model_version', 
  'user_id', 
  'prediction_confidence'
]);

// Format column names for display (handle age ranges and special cases)
export const formatColumnName = (column: string): string => {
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

// Check if a column should be displayed as percentage
export const isPercentageColumn = (header: string): boolean => {
  // If it's a known non-percentage column, return false
  if (KNOWN_COLUMNS.has(header)) {
    return false;
  }
  
  // prediction_confidence is always a percentage
  if (header === 'prediction_confidence') {
    return true;
  }
  
  // Any other column that's not in the known set is likely a probability field
  return true;
};

// Format cell value based on column type
export const formatCellValue = (value: string, header: string): string => {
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
export const getCellAlignmentClass = (header: string): string => {
  if (header === 'user_id') {
    return 'data-pane__cell--left-align';
  }
  // prediction should be centered like other data columns
  // Default to center alignment for dates, percentages, predictions, etc.
  return '';
};

// Chart tooltip formatters
export const formatTooltipValue = (value: number, name: string): [string, string] => {
  if (name === 'Prediction Confidence') {
    return [`${value.toFixed(1)}%`, 'Prediction Confidence'];
  }
  if (name === 'Predicted Category') {
    return ['See category line', 'Predicted Category'];
  }
  return [`${value.toFixed(1)}%`, formatColumnName(name)];
};

export const formatTooltipLabel = (label: string): string => {
  return `Date: ${label}`;
};

// Y-axis tick formatter for percentages
export const formatPercentageTick = (value: number): string => {
  return `${Math.round(value)}%`;
};