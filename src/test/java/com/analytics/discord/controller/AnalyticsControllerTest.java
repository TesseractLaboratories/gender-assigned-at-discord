package com.analytics.discord.controller;

import com.analytics.discord.config.TestSecurityConfig;
import com.analytics.discord.model.GroupInfo;
import com.analytics.discord.model.PredictionRecord;
import com.analytics.discord.model.CsvData;
import com.analytics.discord.service.CsvGenerationService;
import com.analytics.discord.service.FileProcessingService;
import com.analytics.discord.service.GroupDetectionService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(AnalyticsController.class)
@Import(TestSecurityConfig.class)
class AnalyticsControllerTest {
    
    @Autowired
    private MockMvc mockMvc;
    
    @MockBean
    private FileProcessingService fileProcessingService;
    
    @MockBean
    private GroupDetectionService groupDetectionService;
    
    @MockBean
    private CsvGenerationService csvGenerationService;
    
    @Test
    void testDetectGroups_success() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file", "test.json", "application/json", "test content".getBytes());
        
        List<PredictionRecord> mockRecords = List.of(createMockRecord("gender"));
        GroupInfo mockGroupInfo = new GroupInfo(List.of("gender"), 1);
        
        when(fileProcessingService.parseFile(any())).thenReturn(mockRecords);
        when(groupDetectionService.detectGroups(mockRecords)).thenReturn(mockGroupInfo);
        
        mockMvc.perform(multipart("/api/groups").file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.body.availableGroups[0]").value("gender"))
                .andExpect(jsonPath("$.body.totalRecords").value(1));
    }
    
    @Test
    void testDetectGroups_emptyFile() throws Exception {
        MockMultipartFile emptyFile = new MockMultipartFile(
                "file", "test.json", "application/json", "".getBytes());
        
        mockMvc.perform(multipart("/api/groups").file(emptyFile))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.code").value(400))
                .andExpect(jsonPath("$.messages[0]").value("File is empty"));
    }
    
    @Test
    void testAnalyzePredictions_success() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file", "test.json", "application/json", "test content".getBytes());
        
        List<PredictionRecord> allRecords = List.of(createMockRecord("gender"));
        List<PredictionRecord> filteredRecords = List.of(createMockRecord("gender"));
        String mockCsv = "day_pt,prediction,prediction_confidence,model_version,user_id\n2023-01-01,male,0.75,2023-01-01,123";
        CsvData mockCsvData = new CsvData(
            List.of("day_pt", "prediction", "prediction_confidence", "model_version", "user_id"),
            List.of(List.of("2023-01-01", "male", "0.75", "2023-01-01", "123")),
            "gender.csv",
            1
        );
        
        when(fileProcessingService.parseFile(any())).thenReturn(allRecords);
        when(fileProcessingService.filterByGroup(allRecords, "gender")).thenReturn(filteredRecords);
        when(csvGenerationService.generateCsvData(filteredRecords, "gender")).thenReturn(mockCsvData);
        when(csvGenerationService.convertCsvDataToCsvString(mockCsvData)).thenReturn(mockCsv);
        
        mockMvc.perform(multipart("/api/analyze/gender").file(file))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "text/plain"))
                .andExpect(content().string(mockCsv));
    }
    
    @Test
    void testAnalyzePredictions_noRecordsFound() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file", "test.json", "application/json", "test content".getBytes());
        
        List<PredictionRecord> allRecords = List.of(createMockRecord("age"));
        List<PredictionRecord> emptyFilteredRecords = List.of();
        
        when(fileProcessingService.parseFile(any())).thenReturn(allRecords);
        when(fileProcessingService.filterByGroup(allRecords, "gender")).thenReturn(emptyFilteredRecords);
        
        mockMvc.perform(multipart("/api/analyze/gender").file(file))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.code").value(400))
                .andExpect(jsonPath("$.messages[0]").value("No records found for prediction group: gender"));
    }
    
    @Test
    void testHealthEndpoint() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.body").value("Discord Analytics API is running"));
    }
    
    private PredictionRecord createMockRecord(String type) {
        PredictionRecord record = new PredictionRecord();
        record.setPredictionType(type);
        record.setPredictionValue("test-value");
        record.setUserId("123");
        record.setProbability(0.75);
        record.setProbabilities(Map.of("test", 0.75));
        record.setDayPt("2023-01-01 00:00:00 UTC");
        record.setModelVersion("2023-01-01T00:00:00.000000Z");
        return record;
    }
}