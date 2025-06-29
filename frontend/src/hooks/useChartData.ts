import { useMemo } from 'react';
import type { CsvData } from '../types/api';
import { KNOWN_COLUMNS } from '../utils/chartUtils';

// Chart data point interface
export interface ChartDataPoint {
  date: string;
  prediction_confidence: number;
  prediction: string;
  prediction_step_position: number;
  [key: string]: string | number; // For dynamic probability columns
}

// Custom hook for processing CSV data into chart format
export const useChartData = (csvData: CsvData | null) => {
  return useMemo(() => {
    if (!csvData || csvData.headers.length === 0 || csvData.rows.length === 0) {
      return {
        chartData: [],
        probabilityColumns: [],
        headers: [],
        rows: []
      };
    }

    const { headers, rows } = csvData;

    // Find indices of relevant columns
    const dayPtIndex = headers.indexOf('day_pt');
    const predictionConfidenceIndex = headers.indexOf('prediction_confidence');
    const predictionIndex = headers.indexOf('prediction');
    
    // Find all probability columns (excluding known non-probability columns)
    const probabilityColumns = headers.filter(header => !KNOWN_COLUMNS.has(header));
    
    const chartData: ChartDataPoint[] = rows.map(row => {
      const dataPoint: ChartDataPoint = {
        date: row[dayPtIndex] || '',
        prediction_confidence: predictionConfidenceIndex >= 0 ? parseFloat(row[predictionConfidenceIndex]) * 100 : 0,
        prediction: predictionIndex >= 0 ? row[predictionIndex] : '',
        prediction_step_position: 0 // Will be calculated below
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

    return {
      chartData,
      probabilityColumns,
      headers,
      rows
    };
  }, [csvData]);
};