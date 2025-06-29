package com.analytics.discord.service;

import com.analytics.discord.model.PredictionRecord;
import com.analytics.discord.model.CsvData;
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
        assertTrue(header.contains("female"));
        assertTrue(header.contains("male"));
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
        
        assertTrue(header.contains("13_17"));
        assertTrue(header.contains("18_24"));
        assertTrue(header.contains("25_34"));
        assertTrue(header.contains("35_over"));
        
        int prob13Index = header.indexOf("13_17");
        int prob18Index = header.indexOf("18_24");
        assertTrue(prob13Index < prob18Index, "Probability columns should be sorted alphabetically");
    }
    
    // ========== New CsvData Tests ==========
    
    @Test
    void testGenerateCsvData_withGenderPredictions() {
        List<PredictionRecord> records = List.of(
                createGenderRecord("123", "male", 0.75, Map.of("male", 0.75, "female", 0.25)),
                createGenderRecord("456", "female", 0.80, Map.of("male", 0.20, "female", 0.80))
        );
        
        CsvData csvData = csvGenerationService.generateCsvData(records, "gender");
        
        assertNotNull(csvData);
        assertEquals("gender.csv", csvData.getFilename());
        assertEquals(2, csvData.getTotalRecords());
        
        // Verify headers
        List<String> headers = csvData.getHeaders();
        assertEquals(7, headers.size()); // day_pt, prediction, prediction_confidence, female, male, model_version, user_id
        assertEquals("day_pt", headers.get(0));
        assertEquals("prediction", headers.get(1));
        assertEquals("prediction_confidence", headers.get(2));
        assertEquals("female", headers.get(3)); // alphabetically first
        assertEquals("male", headers.get(4));   // alphabetically second
        assertEquals("model_version", headers.get(5));
        assertEquals("user_id", headers.get(6));
        
        // Verify data rows
        List<List<String>> rows = csvData.getRows();
        assertEquals(2, rows.size());
        
        List<String> firstRow = rows.get(0);
        assertEquals("2023-01-01", firstRow.get(0)); // day_pt (trimmed)
        assertEquals("male", firstRow.get(1));       // prediction
        assertEquals("0.75", firstRow.get(2));       // prediction_confidence
        assertEquals("0.25", firstRow.get(3));       // female probability
        assertEquals("0.75", firstRow.get(4));       // male probability
        assertEquals("2023-01-01", firstRow.get(5)); // model_version (trimmed)
        assertEquals("123", firstRow.get(6));        // user_id
    }
    
    @Test
    void testGenerateCsvData_emptyList() {
        CsvData csvData = csvGenerationService.generateCsvData(List.of(), "test");
        
        assertNotNull(csvData);
        assertEquals("test.csv", csvData.getFilename());
        assertEquals(0, csvData.getTotalRecords());
        assertTrue(csvData.getHeaders().isEmpty());
        assertTrue(csvData.getRows().isEmpty());
    }
    
    @Test
    void testGenerateCsvData_nullRecords() {
        CsvData csvData = csvGenerationService.generateCsvData(null, "test");
        
        assertNotNull(csvData);
        assertEquals("test.csv", csvData.getFilename());
        assertEquals(0, csvData.getTotalRecords());
        assertTrue(csvData.getHeaders().isEmpty());
        assertTrue(csvData.getRows().isEmpty());
    }
    
    @Test
    void testConvertCsvDataToCsvString() {
        List<PredictionRecord> records = List.of(
                createGenderRecord("123", "male", 0.75, Map.of("male", 0.75, "female", 0.25))
        );
        
        CsvData csvData = csvGenerationService.generateCsvData(records, "gender");
        String csvString = csvGenerationService.convertCsvDataToCsvString(csvData);
        
        assertNotNull(csvString);
        assertFalse(csvString.isEmpty());
        
        String[] lines = csvString.split("\n");
        assertTrue(lines.length >= 2); // header + data row
        
        String header = lines[0];
        assertTrue(header.contains("day_pt"));
        assertTrue(header.contains("prediction"));
        assertTrue(header.contains("user_id"));
    }
    
    @Test
    void testConvertCsvDataToCsvString_emptyData() {
        CsvData emptyData = new CsvData(List.of(), List.of(), "test.csv", 0);
        String csvString = csvGenerationService.convertCsvDataToCsvString(emptyData);
        
        assertEquals("", csvString);
    }
    
    @Test
    void testConvertCsvDataToCsvString_nullData() {
        String csvString = csvGenerationService.convertCsvDataToCsvString(null);
        
        assertEquals("", csvString);
    }
    
    @Test
    void testUnifiedPipeline_csvDataVsCsvString() {
        // Test that the unified pipeline produces identical results
        List<PredictionRecord> records = List.of(
                createGenderRecord("123", "male", 0.75, Map.of("male", 0.75, "female", 0.25)),
                createAgeRecord("456", "25-34", 0.60, Map.of("13_17", 0.1, "18_24", 0.2, "25_34", 0.6, "35_over", 0.1))
        );
        
        // Generate using unified pipeline
        CsvData csvData = csvGenerationService.generateCsvData(records, "mixed");
        String csvFromData = csvGenerationService.convertCsvDataToCsvString(csvData);
        
        // Generate using legacy method (which should use unified pipeline internally)
        String csvFromLegacy = csvGenerationService.generateCsv(records, "mixed");
        
        // Results should be identical
        assertEquals(csvFromLegacy, csvFromData, "Unified pipeline should produce identical results");
    }
    
    @Test
    void testDynamicProbabilityHandling_csvData() {
        List<PredictionRecord> records = List.of(
                createAgeRecord("123", "25-34", 0.60, Map.of("13_17", 0.1, "25_34", 0.6, "35_over", 0.3)),
                createAgeRecord("456", "35+", 0.70, Map.of("18_24", 0.1, "25_34", 0.2, "35_over", 0.7)) // Different prob fields
        );
        
        CsvData csvData = csvGenerationService.generateCsvData(records, "age");
        
        // Should include all probability fields from all records
        List<String> headers = csvData.getHeaders();
        assertTrue(headers.contains("13_17"));
        assertTrue(headers.contains("18_24"));
        assertTrue(headers.contains("25_34"));
        assertTrue(headers.contains("35_over"));
        
        // Verify alphabetical sorting of probability columns
        int idx13 = headers.indexOf("13_17");
        int idx18 = headers.indexOf("18_24");
        int idx25 = headers.indexOf("25_34");
        int idx35 = headers.indexOf("35_over");
        
        assertTrue(idx13 < idx18 && idx18 < idx25 && idx25 < idx35, 
                "Probability columns should be in alphabetical order");
        
        // Verify rows handle missing probability values
        List<List<String>> rows = csvData.getRows();
        assertEquals(2, rows.size());
        
        // First record has 13_17 but second doesn't - should be empty string in second row
        List<String> secondRow = rows.get(1);
        assertEquals("", secondRow.get(idx13), "Missing probability values should be empty strings");
        assertEquals("0.1", secondRow.get(idx18), "Present probability values should be included");
    }
    
    @Test
    void testCsvData_sortedByDayPt() {
        // Create records with dates out of chronological order
        List<PredictionRecord> records = List.of(
                createRecordWithDate("user3", "male", 0.7, "2023-03-15 00:00:00 UTC"),
                createRecordWithDate("user1", "female", 0.8, "2023-01-10 00:00:00 UTC"),
                createRecordWithDate("user2", "male", 0.6, "2023-02-20 00:00:00 UTC")
        );
        
        CsvData csvData = csvGenerationService.generateCsvData(records, "gender");
        
        // Verify rows are sorted by day_pt chronologically
        List<List<String>> rows = csvData.getRows();
        assertEquals(3, rows.size());
        
        // Should be sorted: 2023-01-10, 2023-02-20, 2023-03-15
        assertEquals("2023-01-10", rows.get(0).get(0)); // First row - earliest date
        assertEquals("2023-02-20", rows.get(1).get(0)); // Second row - middle date  
        assertEquals("2023-03-15", rows.get(2).get(0)); // Third row - latest date
        
        // Verify corresponding user IDs are in correct order
        assertEquals("user1", rows.get(0).get(6)); // user_id is last column
        assertEquals("user2", rows.get(1).get(6));
        assertEquals("user3", rows.get(2).get(6));
    }
    
    private PredictionRecord createRecordWithDate(String userId, String prediction, double confidence, String dayPt) {
        PredictionRecord record = new PredictionRecord();
        record.setUserId(userId);
        record.setPredictionType("gender");
        record.setPredictionValue(prediction);
        record.setProbability(confidence);
        record.setProbabilities(Map.of("male", 0.5, "female", 0.5)); // Simple probabilities
        record.setDayPt(dayPt);
        record.setModelVersion("2023-01-01T00:00:00.000000Z");
        return record;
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