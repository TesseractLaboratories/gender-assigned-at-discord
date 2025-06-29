package com.analytics.discord.model;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.List;

/**
 * Model for structured CSV data that can be easily transmitted as JSON
 * and converted to CSV format on the frontend
 */
@Data
@AllArgsConstructor
public class CsvData {
    /**
     * Column headers in the correct order for CSV output
     */
    private List<String> headers;
    
    /**
     * Data rows, each row contains values corresponding to headers
     */
    private List<List<String>> rows;
    
    /**
     * Suggested filename for the CSV export
     */
    private String filename;
    
    /**
     * Total number of records processed
     */
    private int totalRecords;
}