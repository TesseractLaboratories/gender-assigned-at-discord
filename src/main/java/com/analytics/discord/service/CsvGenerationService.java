package com.analytics.discord.service;

import com.analytics.discord.config.AnalyticsConstants;
import com.analytics.discord.model.CsvOutputRecord;
import com.analytics.discord.model.PredictionRecord;
import com.opencsv.CSVWriter;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.collections4.CollectionUtils;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Service;

import java.io.StringWriter;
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
            sortedProbFields.forEach(field -> headers.add(AnalyticsConstants.PROBABILITY_PREFIX + field));
            headers.add("model_version");
            headers.add("user_id");
            
            csvWriter.writeNext(headers.toArray(new String[0]));
            
            for (CsvOutputRecord record : csvRecords) {
                List<String> row = new ArrayList<>();
                row.add(record.getDayPt());
                row.add(record.getPrediction());
                row.add(String.valueOf(record.getPredictionConfidence()));
                
                for (String probField : sortedProbFields) {
                    Double value = record.getProbabilities().get(probField);
                    row.add(StringUtils.defaultString(Objects.toString(value, null)));
                }
                
                row.add(record.getModelVersion());
                row.add(record.getUserId());
                
                csvWriter.writeNext(row.toArray(new String[0]));
            }
            
        } catch (Exception e) {
            log.error("Failed to generate CSV for {} records: {}", records.size(), e.getMessage(), e);
            throw new IllegalStateException("Failed to generate CSV output", e);
        }
        
        log.info("Successfully generated CSV with {} rows", csvRecords.size());
        
        return stringWriter.toString();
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
}