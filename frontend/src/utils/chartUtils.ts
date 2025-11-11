// Shared chart utilities and configurations
// Now uses centralized design system for consistency

import { CHART_CONFIG, generateColor as designSystemGenerateColor } from '../constants/designSystem';

// Chart color palette - migrated to design system
export const CHART_COLORS = {
  male: CHART_CONFIG.colors.male,
  female: CHART_CONFIG.colors.female,
  non_binary_gender_expansive: CHART_CONFIG.colors.nonBinaryGenderExpansive,
  prediction_confidence: CHART_CONFIG.colors.predictionConfidence,
  prediction_line: CHART_CONFIG.colors.predictionLine
} as const;

// Generate HSL color for unknown categories - re-exported from design system
export const generateColor = designSystemGenerateColor;

// Common chart margins - migrated to design system
export const CHART_MARGINS = CHART_CONFIG.margins;

// Chart dimensions - migrated to design system
export const CHART_DIMENSIONS = CHART_CONFIG.dimensions;

// Tooltip styling - migrated to design system
export const TOOLTIP_STYLE = CHART_CONFIG.tooltip;

// Legend styling - migrated to design system
export const LEGEND_STYLE = CHART_CONFIG.legend;

// Axis configuration - migrated to design system
export const AXIS_CONFIG = CHART_CONFIG.axis;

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