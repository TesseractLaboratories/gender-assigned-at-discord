// Test utilities for converting CSV strings to CsvData objects
import type { CsvData } from '../types/api';

/**
 * Converts a CSV string to a CsvData object for testing
 * This matches the structure returned by the backend analyze-json endpoint
 */
export function createMockCsvData(csvString: string, filename: string = 'test.csv'): CsvData {
  if (!csvString.trim()) {
    return {
      headers: [],
      rows: [],
      filename,
      totalRecords: 0
    };
  }

  const lines = csvString.trim().split('\n');
  const headers = lines[0].split(',');
  const rows = lines.slice(1).map(line => line.split(','));

  return {
    headers,
    rows,
    filename,
    totalRecords: rows.length
  };
}

/**
 * Creates mock CsvData for gender predictions with realistic data
 */
export function createMockGenderCsvData(): CsvData {
  return {
    headers: ['day_pt', 'prediction', 'prediction_confidence', 'male', 'female', 'non_binary_gender_expansive', 'model_version', 'user_id'],
    rows: [
      ['2024-01-01', 'male', '0.85', '0.85', '0.10', '0.05', '1234567890', 'user1'],
      ['2024-01-02', 'female', '0.75', '0.20', '0.75', '0.05', '1234567890', 'user2'],
      ['2024-01-03', 'non_binary_gender_expansive', '0.60', '0.30', '0.10', '0.60', '1234567890', 'user3']
    ],
    filename: 'gender.csv',
    totalRecords: 3
  };
}

/**
 * Creates mock CsvData for age predictions with realistic data
 */
export function createMockAgeCsvData(): CsvData {
  return {
    headers: ['day_pt', 'prediction', 'prediction_confidence', '13-17', '18-24', '25-34', '35+', 'model_version', 'user_id'],
    rows: [
      ['2024-01-01', '25-34', '0.70', '0.05', '0.15', '0.70', '0.10', '1234567890', 'user1'],
      ['2024-01-02', '35+', '0.80', '0.02', '0.08', '0.10', '0.80', '1234567890', 'user2'],
      ['2024-01-03', '18-24', '0.65', '0.10', '0.65', '0.20', '0.05', '1234567890', 'user3']
    ],
    filename: 'age.csv',
    totalRecords: 3
  };
}

/**
 * Creates empty CsvData for testing edge cases
 */
export function createEmptyCsvData(): CsvData {
  return {
    headers: [],
    rows: [],
    filename: 'empty.csv',
    totalRecords: 0
  };
}