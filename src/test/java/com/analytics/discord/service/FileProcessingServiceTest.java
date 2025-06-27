package com.analytics.discord.service;

import com.analytics.discord.model.PredictionRecord;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class FileProcessingServiceTest {
    
    private FileProcessingService fileProcessingService;
    
    @BeforeEach
    void setUp() {
        fileProcessingService = new FileProcessingService();
    }
    
    @Test
    void testParseFile_withGenderPredictions() throws Exception {
        String jsonContent = """
                {"user_id":"123","predicted_gender":"male","probability":0.75,"prob_male":0.75,"prob_female":0.25,"model_version":"2023-01-01T00:00:00.000000Z","day_pt":"2023-01-01 00:00:00 UTC"}
                {"user_id":"456","predicted_gender":"female","probability":0.80,"prob_male":0.20,"prob_female":0.80,"model_version":"2023-01-01T00:00:00.000000Z","day_pt":"2023-01-01 00:00:00 UTC"}
                """;
        
        MockMultipartFile file = new MockMultipartFile(
                "file", "test.json", "application/json", jsonContent.getBytes());
        
        List<PredictionRecord> records = fileProcessingService.parseFile(file);
        
        assertEquals(2, records.size());
        
        PredictionRecord firstRecord = records.get(0);
        assertEquals("123", firstRecord.getUserId());
        assertEquals("gender", firstRecord.getPredictionType());
        assertEquals("male", firstRecord.getPredictionValue());
        assertEquals(0.75, firstRecord.getProbability());
        assertTrue(firstRecord.getProbabilities().containsKey("male"));
        assertEquals(0.75, firstRecord.getProbabilities().get("male"));
    }
    
    @Test
    void testParseFile_ignoresLinesWithoutPredictions() throws Exception {
        String jsonContent = """
                {"user_id":"123","some_other_field":"value"}
                {"user_id":"456","predicted_gender":"male","probability":0.75,"prob_male":0.75,"prob_female":0.25,"model_version":"2023-01-01","day_pt":"2023-01-01"}
                """;
        
        MockMultipartFile file = new MockMultipartFile(
                "file", "test.json", "application/json", jsonContent.getBytes());
        
        List<PredictionRecord> records = fileProcessingService.parseFile(file);
        
        assertEquals(1, records.size());
        assertEquals("456", records.get(0).getUserId());
    }
    
    @Test
    void testFilterByGroup() {
        List<PredictionRecord> records = List.of(
                createMockRecord("gender", "male"),
                createMockRecord("age", "25-34"),
                createMockRecord("gender", "female")
        );
        
        List<PredictionRecord> genderRecords = fileProcessingService.filterByGroup(records, "gender");
        
        assertEquals(2, genderRecords.size());
        assertTrue(genderRecords.stream().allMatch(r -> "gender".equals(r.getPredictionType())));
    }
    
    private PredictionRecord createMockRecord(String type, String value) {
        PredictionRecord record = new PredictionRecord();
        record.setPredictionType(type);
        record.setPredictionValue(value);
        record.setUserId("test-user");
        return record;
    }
}