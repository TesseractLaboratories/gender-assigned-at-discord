// Centralized type exports for better organization and discoverability

// API and core application types
export type {
  ApiError,
  ApiResponse,
  LegacyApiResponse,
  GroupInfo,
  CsvData,
  ValidatedCsvData,
  AppState
} from './api';

export {
  isSuccessResponse,
  isErrorResponse,
  validateCsvData,
  createValidatedCsvData,
  AppState as AppStateValues
} from './api';

// Validation types
export type {
  FileValidationError,
  ValidationResult,
  FileValidationConfig,
  FileDropHandler,
  FileInputHandler,
  FileSelectHandler,
  FileUploadState,
  FileUploadHandlers
} from './validation';

export {
  isFileSizeError,
  isFileTypeError,
  isFileEmptyError,
  isFileCorruptedError,
  isFileMissingError,
  getValidationErrorMessage
} from './validation';

// Chart and visualization types
export type {
  ViewMode,
  ChartDataPoint,
  ChartDataPointWithProbabilities,
  ChartConfiguration,
  ProbabilityColumn,
  ProcessedChartData,
  ChartColorKey,
  ChartColorConfig,
  ChartDimensions,
  TooltipData,
  LegendConfig,
  AxisConfig,
  ExportFormat,
  ExportOptions
} from './chart';

export {
  ViewMode as ViewModeValues,
  isValidViewMode,
  isProbabilityColumn,
  isValidProbability,
  isValidExportFormat
} from './chart';

// Re-export commonly used React types for convenience
export type { FC, ReactNode, PropsWithChildren } from 'react';