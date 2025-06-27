package com.analytics.discord.service;

import com.analytics.discord.model.CsvOutputRecord;
import com.analytics.discord.model.PredictionRecord;
import com.opencsv.CSVWriter;
import org.apache.commons.collections4.CollectionUtils;
import org.apache.commons.lang3.ObjectUtils;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Service;

import java.io.StringWriter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class CsvGenerationService {
    
    public String generateCsv(List<PredictionRecord> records) {
        if (CollectionUtils.isEmpty(records)) {
            return StringUtils.EMPTY;
        }
        
        List<CsvOutputRecord> csvRecords = records.stream()
                .map(this::convertToCsvRecord)
                .collect(Collectors.toList());
        
        Set<String> allProbFields = records.stream()
                .flatMap(record -> record.getProbabilities().keySet().stream())
                .collect(Collectors.toSet());
        
        List<String> sortedProbFields = allProbFields.stream()
                .sorted()
                .collect(Collectors.toList());
        
        StringWriter stringWriter = new StringWriter();
        try (CSVWriter csvWriter = new CSVWriter(stringWriter)) {
            
            List<String> headers = new ArrayList<>();
            headers.add("day_pt");
            headers.add("prediction");
            headers.add("prediction_confidence");
            sortedProbFields.forEach(field -> headers.add("prob_" + field));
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
                    row.add(value != null ? value.toString() : StringUtils.EMPTY);
                }
                
                row.add(record.getModelVersion());
                row.add(record.getUserId());
                
                csvWriter.writeNext(row.toArray(new String[0]));
            }
            
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate CSV", e);
        }
        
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