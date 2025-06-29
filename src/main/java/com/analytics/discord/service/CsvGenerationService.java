package com.analytics.discord.service;

import com.analytics.discord.config.AnalyticsConstants;
import com.analytics.discord.model.PredictionRecord;
import com.analytics.discord.model.CsvData;
import com.opencsv.CSVWriter;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.collections4.CollectionUtils;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Service;

import java.io.StringWriter;
import java.util.regex.Pattern;
import java.util.*;
import java.util.Objects;
import java.util.stream.Collectors;

@Slf4j
@Service
public class CsvGenerationService {
    
    /**
     * Generate structured CSV data as primary format
     * This serves as the single source of truth for both JSON API and CSV generation
     */
    public CsvData generateCsvData(List<PredictionRecord> records, String group) {
        if (CollectionUtils.isEmpty(records)) {
            log.debug("No records provided for CSV data generation");
            return new CsvData(new ArrayList<>(), new ArrayList<>(), group + ".csv", 0);
        }
        
        log.info("Generating structured CSV data for {} records", records.size());
        
        // Single pass to collect probability fields and build data
        Set<String> allProbFields = new TreeSet<>(); // TreeSet keeps sorted order
        List<List<String>> rows = new ArrayList<>();
        
        for (PredictionRecord record : records) {
            if (record == null) continue;
            
            // Collect probability fields
            if (record.getProbabilities() != null) {
                allProbFields.addAll(record.getProbabilities().keySet());
            }
        }
        
        List<String> sortedProbFields = new ArrayList<>(allProbFields);
        
        // Build headers
        List<String> headers = new ArrayList<>();
        headers.add("day_pt");
        headers.add("prediction");
        headers.add("prediction_confidence");
        sortedProbFields.forEach(headers::add);
        headers.add("model_version");
        headers.add("user_id");
        
        // Build rows in second pass (now we know all columns)
        for (PredictionRecord record : records) {
            if (record == null) continue;
            
            List<String> row = new ArrayList<>();
            row.add(trimToDateOnly(record.getDayPt()));
            row.add(record.getPredictionValue());
            row.add(String.valueOf(record.getProbability()));
            
            // Add probability values in correct order
            for (String probField : sortedProbFields) {
                Double value = record.getProbabilities() != null ? 
                    record.getProbabilities().get(probField) : null;
                row.add(StringUtils.defaultString(Objects.toString(value, null)));
            }
            
            row.add(trimToDateOnly(record.getModelVersion()));
            row.add(record.getUserId());
            
            rows.add(row);
        }
        
        // Sort rows by day_pt (first column) for chronological ordering
        rows.sort((row1, row2) -> {
            String date1 = row1.get(0); // day_pt is first column
            String date2 = row2.get(0);
            return date1.compareTo(date2); // Natural string sorting works for YYYY-MM-DD format
        });
        
        log.info("Successfully generated structured CSV data with {} rows", rows.size());
        
        return new CsvData(headers, rows, group + ".csv", rows.size());
    }
    
    /**
     * Generate CSV string from structured data
     * This method converts CsvData to CSV format for backward compatibility
     */
    public String generateCsv(List<PredictionRecord> records) {
        return generateCsv(records, "data");
    }
    
    /**
     * Generate CSV string from structured data with group name
     */
    public String generateCsv(List<PredictionRecord> records, String group) {
        CsvData csvData = generateCsvData(records, group);
        return convertCsvDataToCsvString(csvData);
    }
    
    /**
     * Convert CsvData structure to CSV string format
     */
    public String convertCsvDataToCsvString(CsvData csvData) {
        if (csvData == null || CollectionUtils.isEmpty(csvData.getHeaders())) {
            return StringUtils.EMPTY;
        }
        
        StringWriter stringWriter = new StringWriter();
        try (CSVWriter csvWriter = new CSVWriter(stringWriter)) {
            
            // Write headers
            csvWriter.writeNext(csvData.getHeaders().toArray(new String[0]));
            
            // Write data rows
            for (List<String> row : csvData.getRows()) {
                csvWriter.writeNext(row.toArray(new String[0]));
            }
            
        } catch (Exception e) {
            log.error("Failed to convert CsvData to CSV string: {}", e.getMessage(), e);
            throw new IllegalStateException("Failed to generate CSV output", e);
        }
        
        return stringWriter.toString();
    }
    
    /**
     * Extracts date portion from datetime strings (YYYY-MM-DD)
     * Preserves the original date without timezone conversions
     * 
     * @param dateTimeString Input datetime string (e.g., "2023-02-22 00:00:00 UTC", "2023-02-15T00:00:00.000000Z")
     * @return Date-only string (e.g., "2023-02-22") or original string if no date pattern found
     */
    private String trimToDateOnly(String dateTimeString) {
        if (StringUtils.isBlank(dateTimeString)) {
            return dateTimeString;
        }
        
        String trimmed = dateTimeString.trim();
        
        // Extract YYYY-MM-DD pattern from the beginning of the string
        // This works for both "2023-02-22 00:00:00 UTC" and "2023-02-15T00:00:00.000000Z"
        Pattern datePattern = Pattern.compile("^(\\d{4}-\\d{2}-\\d{2})");
        java.util.regex.Matcher matcher = datePattern.matcher(trimmed);
        
        if (matcher.find()) {
            return matcher.group(1);
        }
        
        // If no date pattern found, return original string
        return trimmed;
    }
}