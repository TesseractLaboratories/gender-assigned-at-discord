import { describe, it, expect, vi, beforeEach } from 'vitest';
import { convertCsvDataToCsv, downloadCsv, CsvData } from './csvUtils';

describe('csvUtils', () => {
  describe('convertCsvDataToCsv', () => {
    it('should convert simple CSV data to CSV string', () => {
      const csvData: CsvData = {
        headers: ['name', 'age', 'city'],
        rows: [
          ['John', '25', 'New York'],
          ['Jane', '30', 'Los Angeles']
        ],
        filename: 'test.csv',
        totalRecords: 2
      };

      const result = convertCsvDataToCsv(csvData);
      const lines = result.split('\n');

      expect(lines[0]).toBe('name,age,city');
      expect(lines[1]).toBe('John,25,New York');
      expect(lines[2]).toBe('Jane,30,Los Angeles');
    });

    it('should handle empty data', () => {
      const csvData: CsvData = {
        headers: [],
        rows: [],
        filename: 'empty.csv',
        totalRecords: 0
      };

      const result = convertCsvDataToCsv(csvData);
      expect(result).toBe('');
    });

    it('should escape commas in values', () => {
      const csvData: CsvData = {
        headers: ['name', 'description'],
        rows: [
          ['John Doe', 'A person, who likes coding'],
          ['Jane Smith', 'Another person, with hobbies']
        ],
        filename: 'test.csv',
        totalRecords: 2
      };

      const result = convertCsvDataToCsv(csvData);
      const lines = result.split('\n');

      expect(lines[1]).toBe('John Doe,"A person, who likes coding"');
      expect(lines[2]).toBe('Jane Smith,"Another person, with hobbies"');
    });

    it('should escape quotes in values', () => {
      const csvData: CsvData = {
        headers: ['name', 'quote'],
        rows: [
          ['John', 'He said "Hello"'],
          ['Jane', 'She replied "Hi there"']
        ],
        filename: 'test.csv',
        totalRecords: 2
      };

      const result = convertCsvDataToCsv(csvData);
      const lines = result.split('\n');

      expect(lines[1]).toBe('John,"He said ""Hello"""');
      expect(lines[2]).toBe('Jane,"She replied ""Hi there"""');
    });

    it('should handle newlines in values', () => {
      const csvData: CsvData = {
        headers: ['name', 'address'],
        rows: [
          ['John', '123 Main St\nApt 4B'],
          ['Jane', '456 Oak Ave\nSuite 10']
        ],
        filename: 'test.csv',
        totalRecords: 2
      };

      const result = convertCsvDataToCsv(csvData);
      
      // Check that the result contains properly quoted values with embedded newlines
      expect(result).toContain('John,"123 Main St\nApt 4B"');
      expect(result).toContain('Jane,"456 Oak Ave\nSuite 10"');
      
      // Verify the header is present
      expect(result).toContain('name,address');
    });

    it('should handle empty values and null-like strings', () => {
      const csvData: CsvData = {
        headers: ['name', 'optional', 'empty'],
        rows: [
          ['John', '', ''],
          ['Jane', 'null', 'undefined'],
          ['Bob', '0', 'false']
        ],
        filename: 'test.csv',
        totalRecords: 3
      };

      const result = convertCsvDataToCsv(csvData);
      const lines = result.split('\n');

      expect(lines[1]).toBe('John,,');
      expect(lines[2]).toBe('Jane,null,undefined');
      expect(lines[3]).toBe('Bob,0,false');
    });

    it('should handle prediction data format', () => {
      const csvData: CsvData = {
        headers: ['day_pt', 'prediction', 'prediction_confidence', 'female', 'male', 'model_version', 'user_id'],
        rows: [
          ['2023-01-01', 'male', '0.75', '0.25', '0.75', '2023-01-01', '123'],
          ['2023-01-02', 'female', '0.80', '0.80', '0.20', '2023-01-02', '456']
        ],
        filename: 'gender.csv',
        totalRecords: 2
      };

      const result = convertCsvDataToCsv(csvData);
      const lines = result.split('\n');

      expect(lines[0]).toBe('day_pt,prediction,prediction_confidence,female,male,model_version,user_id');
      expect(lines[1]).toBe('2023-01-01,male,0.75,0.25,0.75,2023-01-01,123');
      expect(lines[2]).toBe('2023-01-02,female,0.80,0.80,0.20,2023-01-02,456');
    });

    it('should add UTF-8 BOM for Excel compatibility', () => {
      const csvData: CsvData = {
        headers: ['name'],
        rows: [['Test']],
        filename: 'test.csv',
        totalRecords: 1
      };

      const result = convertCsvDataToCsv(csvData, { addBom: true });
      expect(result.charCodeAt(0)).toBe(0xFEFF); // UTF-8 BOM
    });

    it('should handle large datasets efficiently', () => {
      // Create a large dataset
      const headers = ['col1', 'col2', 'col3', 'col4', 'col5'];
      const rows: string[][] = [];
      for (let i = 0; i < 1000; i++) {
        rows.push([`value${i}`, `data${i}`, `item${i}`, `test${i}`, `row${i}`]);
      }

      const csvData: CsvData = {
        headers,
        rows,
        filename: 'large.csv',
        totalRecords: 1000
      };

      const start = performance.now();
      const result = convertCsvDataToCsv(csvData);
      const end = performance.now();

      expect(result.split('\n')).toHaveLength(1001); // headers + 1000 rows
      expect(end - start).toBeLessThan(100); // Should complete in under 100ms
    });
  });

  describe('downloadCsv', () => {
    // Mock URL.createObjectURL and document.createElement for testing
    const mockCreateObjectURL = vi.fn();
    const mockRevokeObjectURL = vi.fn();
    const mockClick = vi.fn();
    const mockAppendChild = vi.fn();
    const mockRemoveChild = vi.fn();

    beforeEach(() => {
      // Reset mocks
      mockCreateObjectURL.mockClear();
      mockRevokeObjectURL.mockClear();
      mockClick.mockClear();
      mockAppendChild.mockClear();
      mockRemoveChild.mockClear();

      // Mock global objects
      global.URL = {
        createObjectURL: mockCreateObjectURL,
        revokeObjectURL: mockRevokeObjectURL
      } as any;

      global.document = {
        createElement: vi.fn(() => ({
          click: mockClick,
          href: '',
          download: '',
          style: { display: '' }
        })),
        body: {
          appendChild: mockAppendChild,
          removeChild: mockRemoveChild
        }
      } as any;

      mockCreateObjectURL.mockReturnValue('blob:mock-url');
    });

    it('should trigger download with correct filename', () => {
      const csvData: CsvData = {
        headers: ['name'],
        rows: [['Test']],
        filename: 'test.csv',
        totalRecords: 1
      };

      downloadCsv(csvData);

      expect(mockCreateObjectURL).toHaveBeenCalledWith(expect.any(Blob));
      expect(mockAppendChild).toHaveBeenCalled();
      expect(mockClick).toHaveBeenCalled();
      expect(mockRemoveChild).toHaveBeenCalled();
      expect(mockRevokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
    });

    it('should handle custom filename', () => {
      const csvData: CsvData = {
        headers: ['name'],
        rows: [['Test']],
        filename: 'original.csv',
        totalRecords: 1
      };

      downloadCsv(csvData, 'custom-name.csv');

      // We can't directly test the download attribute, but we ensure the download process is triggered
      expect(mockClick).toHaveBeenCalled();
    });
  });
});