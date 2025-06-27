package com.analytics.discord.service;

import com.analytics.discord.model.PredictionRecord;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class CsvGenerationServiceTest {
    
    private CsvGenerationService csvGenerationService;
    
    @BeforeEach
    void setUp() {
        csvGenerationService = new CsvGenerationService();
    }
    
    @Test
    void testGenerateCsv_withGenderPredictions() {
        List<PredictionRecord> records = List.of(
                createGenderRecord("123", "male", 0.75, Map.of("male", 0.75, "female", 0.25)),
                createGenderRecord("456", "female", 0.80, Map.of("male", 0.20, "female", 0.80))
        );
        
        String csv = csvGenerationService.generateCsv(records);
        
        assertNotNull(csv);
        assertFalse(csv.isEmpty());
        
        String[] lines = csv.split("\n");
        assertTrue(lines.length >= 3); // header + 2 data rows
        
        String header = lines[0];
        assertTrue(header.contains("day_pt"));
        assertTrue(header.contains("prediction"));
        assertTrue(header.contains("prediction_confidence"));
        assertTrue(header.contains("prob_female"));
        assertTrue(header.contains("prob_male"));
        assertTrue(header.contains("model_version"));
        assertTrue(header.contains("user_id"));
        
        String firstDataRow = lines[1];
        assertTrue(firstDataRow.contains("male"));
        assertTrue(firstDataRow.contains("0.75"));
        assertTrue(firstDataRow.contains("123"));
    }
    
    @Test
    void testGenerateCsv_emptyList() {
        String csv = csvGenerationService.generateCsv(List.of());
        assertEquals("", csv);
    }
    
    @Test
    void testGenerateCsv_dynamicProbabilityColumns() {
        List<PredictionRecord> records = List.of(
                createAgeRecord("123", "25-34", 0.60, Map.of("13_17", 0.1, "18_24", 0.2, "25_34", 0.6, "35_over", 0.1)),
                createAgeRecord("456", "35+", 0.70, Map.of("13_17", 0.05, "18_24", 0.15, "25_34", 0.10, "35_over", 0.70))
        );
        
        String csv = csvGenerationService.generateCsv(records);
        String[] lines = csv.split("\n");
        String header = lines[0];
        
        assertTrue(header.contains("prob_13_17"));
        assertTrue(header.contains("prob_18_24"));
        assertTrue(header.contains("prob_25_34"));
        assertTrue(header.contains("prob_35_over"));
        
        int prob13Index = header.indexOf("prob_13_17");
        int prob18Index = header.indexOf("prob_18_24");
        assertTrue(prob13Index < prob18Index, "Probability columns should be sorted alphabetically");
    }
    
    private PredictionRecord createGenderRecord(String userId, String prediction, double confidence, Map<String, Double> probabilities) {
        PredictionRecord record = new PredictionRecord();
        record.setUserId(userId);
        record.setPredictionType("gender");
        record.setPredictionValue(prediction);
        record.setProbability(confidence);
        record.setProbabilities(probabilities);
        record.setDayPt("2023-01-01 00:00:00 UTC");
        record.setModelVersion("2023-01-01T00:00:00.000000Z");
        return record;
    }
    
    private PredictionRecord createAgeRecord(String userId, String prediction, double confidence, Map<String, Double> probabilities) {
        PredictionRecord record = new PredictionRecord();
        record.setUserId(userId);
        record.setPredictionType("age");
        record.setPredictionValue(prediction);
        record.setProbability(confidence);
        record.setProbabilities(probabilities);
        record.setDayPt("2023-01-01 00:00:00 UTC");
        record.setModelVersion("2023-01-01T00:00:00.000000Z");
        return record;
    }
}