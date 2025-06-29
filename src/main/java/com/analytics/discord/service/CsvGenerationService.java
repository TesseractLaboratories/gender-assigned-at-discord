package com.analytics.discord.service;

import com.analytics.discord.config.AnalyticsConstants;
import com.analytics.discord.model.CsvOutputRecord;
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
    
    public String generateCsv(List<PredictionRecord> records) {
        if (CollectionUtils.isEmpty(records)) {
            log.debug("No records provided for CSV generation");
            return StringUtils.EMPTY;
        }
        
        log.info("Generating CSV for {} records", records.size());
        
        // Single pass to collect both CSV records and probability fields
        Set<String> allProbFields = new TreeSet<>(); // TreeSet keeps sorted order
        List<CsvOutputRecord> csvRecords = records.stream()
                .filter(Objects::nonNull)
                .map(record -> {
                    // Collect probability fields during the same pass
                    if (record.getProbabilities() != null) {
                        allProbFields.addAll(record.getProbabilities().keySet());
                    }
                    return convertToCsvRecord(record);
                })
                .toList();
        
        List<String> sortedProbFields = new ArrayList<>(allProbFields);
        
        StringWriter stringWriter = new StringWriter();
        try (CSVWriter csvWriter = new CSVWriter(stringWriter)) {
            
            List<String> headers = new ArrayList<>();
            headers.add("day_pt");
            headers.add("prediction");
            headers.add("prediction_confidence");
            sortedProbFields.forEach(field -> headers.add(field));
            headers.add("model_version");
            headers.add("user_id");
            
            csvWriter.writeNext(headers.toArray(new String[0]));
            
            for (CsvOutputRecord record : csvRecords) {
                List<String> row = new ArrayList<>();
                row.add(trimToDateOnly(record.dayPt()));
                row.add(record.prediction());
                row.add(String.valueOf(record.predictionConfidence()));
                
                for (String probField : sortedProbFields) {
                    Double value = record.probabilities().get(probField);
                    row.add(StringUtils.defaultString(Objects.toString(value, null)));
                }
                
                row.add(trimToDateOnly(record.modelVersion()));
                row.add(record.userId());
                
                csvWriter.writeNext(row.toArray(new String[0]));
            }
            
        } catch (Exception e) {
            log.error("Failed to generate CSV for {} records: {}", records.size(), e.getMessage(), e);
            throw new IllegalStateException("Failed to generate CSV output", e);
        }
        
        log.info("Successfully generated CSV with {} rows", csvRecords.size());
        
        return stringWriter.toString();
    }
    
    /**
     * Generate structured CSV data as JSON-friendly format
     * This is more network-friendly than raw CSV for large datasets
     */
    public CsvData generateCsvData(List<PredictionRecord> records, String group) {
        if (CollectionUtils.isEmpty(records)) {
            log.debug("No records provided for CSV data generation");
            return new CsvData(new ArrayList<>(), new ArrayList<>(), group + ".csv", 0);
        }
        
        log.info("Generating structured CSV data for {} records", records.size());
        
        // Single pass to collect both CSV records and probability fields
        Set<String> allProbFields = new TreeSet<>(); // TreeSet keeps sorted order
        List<CsvOutputRecord> csvRecords = records.stream()
                .filter(Objects::nonNull)
                .map(record -> {
                    // Collect probability fields during the same pass
                    if (record.getProbabilities() != null) {
                        allProbFields.addAll(record.getProbabilities().keySet());
                    }
                    return convertToCsvRecord(record);
                })
                .toList();
        
        List<String> sortedProbFields = new ArrayList<>(allProbFields);
        
        // Build headers
        List<String> headers = new ArrayList<>();
        headers.add("day_pt");
        headers.add("prediction");
        headers.add("prediction_confidence");
        sortedProbFields.forEach(field -> headers.add(field));
        headers.add("model_version");
        headers.add("user_id");
        
        // Build rows
        List<List<String>> rows = new ArrayList<>();
        for (CsvOutputRecord record : csvRecords) {
            List<String> row = new ArrayList<>();
            row.add(trimToDateOnly(record.dayPt()));
            row.add(record.prediction());
            row.add(String.valueOf(record.predictionConfidence()));
            
            for (String probField : sortedProbFields) {
                Double value = record.probabilities().get(probField);
                row.add(StringUtils.defaultString(Objects.toString(value, null)));
            }
            
            row.add(trimToDateOnly(record.modelVersion()));
            row.add(record.userId());
            
            rows.add(row);
        }
        
        log.info("Successfully generated structured CSV data with {} rows", csvRecords.size());
        
        return new CsvData(headers, rows, group + ".csv", csvRecords.size());
    }
    
    private CsvOutputRecord convertToCsvRecord(PredictionRecord record) {
        return new CsvOutputRecord(
                record.getDayPt(),
                record.getPredictionValue(),
                record.getProbability(),
                record.getProbabilities(),
                record.getModelVersion(),
                record.getUserId()
        );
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