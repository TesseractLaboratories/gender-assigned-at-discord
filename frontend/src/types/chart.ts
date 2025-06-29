// Enhanced chart data types for better type safety and validation

import { KNOWN_COLUMNS } from '../utils/chartUtils';

// View mode with branded types for better type safety
export const ViewMode = {
  TABLE: 'table',
  CHART: 'chart'
} as const;

export type ViewMode = typeof ViewMode[keyof typeof ViewMode];

// Type guard for view mode validation
export function isValidViewMode(mode: string): mode is ViewMode {
  return Object.values(ViewMode).includes(mode as ViewMode);
}

// Base chart data point with strict typing
export interface ChartDataPoint {
  readonly date: string;
  readonly prediction_confidence: number;
  readonly prediction: string;
  readonly prediction_step_position: number;
}

// Extended chart data point with probability columns
export interface ChartDataPointWithProbabilities extends ChartDataPoint {
  readonly probabilityColumns: Record<string, number>;
}

// Chart configuration types
export interface ChartConfiguration {
  readonly showAdvanced: boolean;
  readonly viewMode: ViewMode;
  readonly expandedView: boolean;
}

// Probability column validation
export interface ProbabilityColumn {
  readonly key: string;
  readonly value: number;
  readonly isPercentage: boolean;
}

// Type guard for probability columns
export function isProbabilityColumn(key: string, value: unknown): value is number {
  return typeof value === 'number' && 
         key !== 'prediction_step_position' && 
         key !== 'prediction_confidence' && 
         !KNOWN_COLUMNS.has(key);
}

// Type guard for valid probability value (0-1)
export function isValidProbability(value: number): boolean {
  return value >= 0 && value <= 1;
}

// Chart data processing result
export interface ProcessedChartData {
  readonly chartData: readonly ChartDataPointWithProbabilities[];
  readonly probabilityColumns: readonly string[];
  readonly headers: readonly string[];
  readonly rows: readonly (readonly string[])[];
  readonly isValid: boolean;
}

// Chart color mapping types
export type ChartColorKey = 'male' | 'female' | 'non_binary_gender_expansive' | 'prediction_confidence' | 'prediction_line';

export interface ChartColorConfig {
  readonly [K in ChartColorKey]: string;
}

// Chart dimensions and layout
export interface ChartDimensions {
  readonly width: string | number;
  readonly height: number;
  readonly margin: {
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
    readonly left: number;
  };
}

// Chart tooltip data
export interface TooltipData {
  readonly label: string;
  readonly value: number;
  readonly name: string;
  readonly color: string;
  readonly isPercentage: boolean;
}

// Chart legend configuration
export interface LegendConfig {
  readonly show: boolean;
  readonly position: 'top' | 'bottom' | 'left' | 'right';
  readonly textStyle: {
    readonly textShadow: string;
    readonly fontWeight: string | number;
  };
}

// Axis configuration for charts
export interface AxisConfig {
  readonly fontSize: number;
  readonly tickAngle: number;
  readonly height: number;
  readonly percentageTicks: readonly number[];
  readonly showGrid: boolean;
}

// Export format options
export type ExportFormat = 'png' | 'svg' | 'csv';

export interface ExportOptions {
  readonly format: ExportFormat;
  readonly filename?: string;
  readonly quality?: number; // For PNG exports
  readonly includeData?: boolean; // Whether to include raw data
}

// Type guard for export format validation
export function isValidExportFormat(format: string): format is ExportFormat {
  return ['png', 'svg', 'csv'].includes(format);
}