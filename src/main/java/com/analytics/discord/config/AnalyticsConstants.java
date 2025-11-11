package com.analytics.discord.config;

public final class AnalyticsConstants {
    
    // Field prefixes for JSON parsing
    public static final String PREDICTED_PREFIX = "predicted_";
    public static final String PROBABILITY_PREFIX = "prob_";
    
    // File extensions
    public static final String CSV_EXTENSION = "_predictions.csv";
    
    // Error messages
    public static final String EMPTY_FILE_ERROR = "File is empty";
    public static final String NO_RECORDS_ERROR_TEMPLATE = "No records found for prediction group: %s";
    public static final String FILE_PROCESSING_ERROR_TEMPLATE = "Error processing file: %s";
    public static final String JSON_PARSE_ERROR_TEMPLATE = "Failed to parse JSON line: %s";
    
    // API responses
    public static final String HEALTH_RESPONSE = "Discord Analytics API is running";
    
    private AnalyticsConstants() {
        // Utility class - prevent instantiation
    }
}