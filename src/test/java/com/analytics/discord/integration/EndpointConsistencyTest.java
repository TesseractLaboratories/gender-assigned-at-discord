package com.analytics.discord.integration;

import com.analytics.discord.model.CsvData;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.*;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Paths;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Integration test to verify that both CSV and JSON endpoints produce consistent data
 * This ensures that the unified pipeline works correctly across both API endpoints
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class EndpointConsistencyTest {

    @LocalServerPort
    private int port;

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void testBothEndpoints_produceSameDataStructure() throws Exception {
        String baseUrl = "http://localhost:" + port;
        
        // Prepare multipart request for file upload  
        byte[] testFileContent = getClass().getClassLoader()
            .getResourceAsStream("test-predictions.json").readAllBytes();
        
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", new org.springframework.core.io.ByteArrayResource(testFileContent) {
            @Override
            public String getFilename() {
                return "test-predictions.json";
            }
        });
        
        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);
        
        // Call JSON endpoint
        ResponseEntity<String> jsonResponse = restTemplate.exchange(
            baseUrl + "/api/analyze-json/gender", 
            HttpMethod.POST, 
            requestEntity, 
            String.class
        );
        
        // Call CSV endpoint
        ResponseEntity<String> csvResponse = restTemplate.exchange(
            baseUrl + "/api/analyze/gender", 
            HttpMethod.POST, 
            requestEntity, 
            String.class
        );
        
        // Validate responses
        assertEquals(HttpStatus.OK, jsonResponse.getStatusCode());
        assertEquals(HttpStatus.OK, csvResponse.getStatusCode());
        
        // Parse JSON response (wrapped in ApiResponseWrapper)
        com.fasterxml.jackson.databind.JsonNode jsonNode = objectMapper.readTree(jsonResponse.getBody());
        CsvData csvData = objectMapper.convertValue(jsonNode.get("body"), CsvData.class);
        String csvResponseBody = csvResponse.getBody();
        
        // Validate data consistency
        assertNotNull(csvData, "JSON endpoint should return CsvData structure");
        assertNotNull(csvResponseBody, "CSV endpoint should return data");
        assertTrue(csvResponseBody.length() > 0, "CSV response should not be empty");
        
        String[] csvLines = csvResponseBody.split("\n");
        assertTrue(csvLines.length > 1, "CSV should have header + data rows");
        
        // Both endpoints should process same number of records
        assertEquals(csvData.getTotalRecords(), csvLines.length - 1, 
            "Both endpoints should process same number of records");
        
        // Validate headers match
        String csvHeader = csvLines[0];
        assertEquals(csvData.getHeaders().size(), csvHeader.split(",").length,
            "Header field count should match between endpoints");
        
        // Verify key headers exist
        assertTrue(csvData.getHeaders().contains("day_pt"));
        assertTrue(csvHeader.contains("day_pt"));
        assertTrue(csvData.getHeaders().contains("prediction"));
        assertTrue(csvHeader.contains("prediction"));
        assertTrue(csvData.getHeaders().contains("user_id"));
        assertTrue(csvHeader.contains("user_id"));
        
        // Validate filename
        assertEquals("gender.csv", csvData.getFilename());
        
        // Validate row count consistency
        assertEquals(csvData.getRows().size(), csvLines.length - 1);
        
        // Validate chronological sorting (if multiple records)
        if (csvData.getRows().size() > 1) {
            String firstDate = csvData.getRows().get(0).get(0);
            String lastDate = csvData.getRows().get(csvData.getRows().size() - 1).get(0);
            assertTrue(firstDate.compareTo(lastDate) <= 0, 
                "JSON data should be chronologically sorted");
        }
    }

    @Test
    void testBothEndpoints_handleEmptyResults() throws Exception {
        String baseUrl = "http://localhost:" + port;
        
        // Create minimal JSON that won't match any prediction groups
        String emptyJsonData = "{\"user_id\":\"test\",\"day_pt\":\"2023-01-01\"}\n";
        byte[] emptyFileContent = emptyJsonData.getBytes();
        
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", new org.springframework.core.io.ByteArrayResource(emptyFileContent) {
            @Override
            public String getFilename() {
                return "empty.json";
            }
        });
        
        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);
        
        // Both endpoints should handle gracefully (likely return error for no matching data)
        ResponseEntity<String> jsonResponse = restTemplate.exchange(
            baseUrl + "/api/analyze-json/gender", 
            HttpMethod.POST, 
            requestEntity, 
            String.class
        );
        
        ResponseEntity<String> csvResponse = restTemplate.exchange(
            baseUrl + "/api/analyze/gender", 
            HttpMethod.POST, 
            requestEntity, 
            String.class
        );
        
        // Both should return same status (likely 400 for no matching records)
        assertEquals(jsonResponse.getStatusCode(), csvResponse.getStatusCode(),
            "Both endpoints should handle empty data with same status code");
    }

    @Test
    void testEndpoints_useSameFieldTransformations() throws Exception {
        String baseUrl = "http://localhost:" + port;
        
        byte[] testFileContent = getClass().getClassLoader()
            .getResourceAsStream("test-predictions.json").readAllBytes();
        
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", new org.springframework.core.io.ByteArrayResource(testFileContent) {
            @Override
            public String getFilename() {
                return "test-predictions.json";
            }
        });
        
        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);
        
        // Get both responses
        ResponseEntity<String> jsonResponse = restTemplate.exchange(
            baseUrl + "/api/analyze-json/gender", 
            HttpMethod.POST, 
            requestEntity, 
            String.class
        );
        
        ResponseEntity<String> csvResponse = restTemplate.exchange(
            baseUrl + "/api/analyze/gender", 
            HttpMethod.POST, 
            requestEntity, 
            String.class
        );
        
        assertEquals(HttpStatus.OK, jsonResponse.getStatusCode());
        assertEquals(HttpStatus.OK, csvResponse.getStatusCode());
        
        // Parse responses (JSON is wrapped in ApiResponseWrapper)
        com.fasterxml.jackson.databind.JsonNode jsonNode = objectMapper.readTree(jsonResponse.getBody());
        CsvData jsonData = objectMapper.convertValue(jsonNode.get("body"), CsvData.class);
        String csvResponseBody = csvResponse.getBody();
        
        // Verify both use same field transformations
        assertTrue(jsonData.getHeaders().contains("prediction_confidence"), 
            "JSON should use transformed field name 'prediction_confidence'");
        assertTrue(csvResponseBody.contains("prediction_confidence"),
            "CSV should use transformed field name 'prediction_confidence'");
        
        assertTrue(jsonData.getHeaders().contains("prediction"),
            "JSON should use transformed field name 'prediction'");
        assertTrue(csvResponseBody.contains("prediction"),
            "CSV should use transformed field name 'prediction'");
        
        // Verify date trimming (YYYY-MM-DD format)
        if (!jsonData.getRows().isEmpty()) {
            String jsonDate = jsonData.getRows().get(0).get(0);
            assertTrue(jsonDate.matches("\\d{4}-\\d{2}-\\d{2}"),
                "JSON should trim dates to YYYY-MM-DD format: " + jsonDate);
            
            String csvFirstRow = csvResponseBody.split("\n")[1];
            String csvDate = csvFirstRow.split(",")[0].replace("\"", "");
            assertTrue(csvDate.matches("\\d{4}-\\d{2}-\\d{2}"),
                "CSV should trim dates to YYYY-MM-DD format: " + csvDate);
            
            // Dates should be identical
            assertEquals(jsonDate, csvDate, 
                "Date formatting should be identical between endpoints");
        }
    }
}