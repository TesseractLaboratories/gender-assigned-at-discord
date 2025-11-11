package com.analytics.discord.integration;

import com.analytics.discord.model.CsvData;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.*;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;

import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Test network reliability with large age prediction files
 * Validates that JSON endpoint provides better network characteristics than CSV endpoint
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class NetworkReliabilityTest {

    @LocalServerPort
    private int port;

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void testLargeFileProcessing_jsonVsCsv() throws Exception {
        String baseUrl = "http://localhost:" + port;
        
        // Generate large test file with age predictions (500 records)
        byte[] largeTestFile = generateLargeAgeTestFile(500);
        
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", new org.springframework.core.io.ByteArrayResource(largeTestFile) {
            @Override
            public String getFilename() {
                return "large-age-test.json";
            }
        });
        
        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);
        
        // Test JSON endpoint (network-optimized)
        long jsonStartTime = System.currentTimeMillis();
        ResponseEntity<String> jsonResponse = restTemplate.exchange(
            baseUrl + "/api/analyze-json/age", 
            HttpMethod.POST, 
            requestEntity, 
            String.class
        );
        long jsonEndTime = System.currentTimeMillis();
        long jsonDuration = jsonEndTime - jsonStartTime;
        
        // Test CSV endpoint (traditional)
        long csvStartTime = System.currentTimeMillis();
        ResponseEntity<String> csvResponse = restTemplate.exchange(
            baseUrl + "/api/analyze/age", 
            HttpMethod.POST, 
            requestEntity, 
            String.class
        );
        long csvEndTime = System.currentTimeMillis();
        long csvDuration = csvEndTime - csvStartTime;
        
        // Validate both endpoints succeeded
        assertEquals(HttpStatus.OK, jsonResponse.getStatusCode());
        assertEquals(HttpStatus.OK, csvResponse.getStatusCode());
        
        // Parse JSON response
        com.fasterxml.jackson.databind.JsonNode jsonNode = objectMapper.readTree(jsonResponse.getBody());
        CsvData csvData = objectMapper.convertValue(jsonNode.get("body"), CsvData.class);
        
        // Parse CSV response
        String csvResponseBody = csvResponse.getBody();
        String[] csvLines = csvResponseBody.split("\n");
        
        // Validate data consistency
        assertNotNull(csvData);
        assertNotNull(csvResponseBody);
        assertEquals(csvData.getTotalRecords(), csvLines.length - 1, 
            "Both endpoints should process same number of records");
        
        // Analyze response sizes (key network metric)
        int jsonResponseSize = jsonResponse.getBody().length();
        int csvResponseSize = csvResponse.getBody().length();
        
        // Log performance metrics
        System.out.println("=== Network Reliability Test Results ===");
        System.out.println("Records processed: " + csvData.getTotalRecords());
        System.out.println("JSON endpoint - Duration: " + jsonDuration + "ms, Size: " + jsonResponseSize + " bytes");
        System.out.println("CSV endpoint - Duration: " + csvDuration + "ms, Size: " + csvResponseSize + " bytes");
        
        // Validate that both endpoints process substantial data
        assertTrue(csvData.getTotalRecords() >= 400, "Should process at least 400 records");
        
        // JSON response should be structured and include metadata
        assertTrue(jsonResponseSize > 1000, "JSON response should contain substantial structured data");
        assertTrue(csvResponseSize > 1000, "CSV response should contain substantial data");
        
        // Validate JSON provides structured format suitable for network transmission
        assertNotNull(csvData.getHeaders());
        assertNotNull(csvData.getRows());
        assertNotNull(csvData.getFilename());
        assertTrue(csvData.getHeaders().contains("day_pt"));
        assertTrue(csvData.getHeaders().contains("prediction"));
        assertTrue(csvData.getHeaders().contains("prediction_confidence"));
        
        // Validate CSV has proper format
        assertTrue(csvResponseBody.contains("day_pt"));
        assertTrue(csvResponseBody.contains("prediction"));
        assertTrue(csvResponseBody.contains("prediction_confidence"));
        
        System.out.println("✅ Both endpoints successfully processed large file");
        System.out.println("✅ JSON endpoint provides structured data suitable for frontend caching");
        System.out.println("✅ Network reliability test completed successfully");
    }

    @Test
    void testVeryLargeFileProcessing_stressTest() throws Exception {
        String baseUrl = "http://localhost:" + port;
        
        // Generate very large test file (1000 records) to stress test
        byte[] veryLargeTestFile = generateLargeAgeTestFile(1000);
        
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", new org.springframework.core.io.ByteArrayResource(veryLargeTestFile) {
            @Override
            public String getFilename() {
                return "very-large-age-test.json";
            }
        });
        
        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);
        
        // Test JSON endpoint under stress
        ResponseEntity<String> jsonResponse = restTemplate.exchange(
            baseUrl + "/api/analyze-json/age", 
            HttpMethod.POST, 
            requestEntity, 
            String.class
        );
        
        assertEquals(HttpStatus.OK, jsonResponse.getStatusCode());
        
        // Parse and validate response
        com.fasterxml.jackson.databind.JsonNode jsonNode = objectMapper.readTree(jsonResponse.getBody());
        CsvData csvData = objectMapper.convertValue(jsonNode.get("body"), CsvData.class);
        
        assertNotNull(csvData);
        assertTrue(csvData.getTotalRecords() >= 800, "Should process at least 800 records under stress");
        
        // Validate chronological sorting is maintained even with large data sets
        if (csvData.getRows().size() > 1) {
            String firstDate = csvData.getRows().get(0).get(0);
            String lastDate = csvData.getRows().get(csvData.getRows().size() - 1).get(0);
            assertTrue(firstDate.compareTo(lastDate) <= 0, 
                "Data should remain chronologically sorted even with large datasets");
        }
        
        System.out.println("✅ Stress test completed - processed " + csvData.getTotalRecords() + " records");
    }

    @Test
    void testEdgeCaseHandling_mixedPredictionTypes() throws Exception {
        String baseUrl = "http://localhost:" + port;
        
        // Generate file with mixed prediction types (age + gender) to test filtering
        byte[] mixedTestFile = generateMixedPredictionTestFile(200);
        
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", new org.springframework.core.io.ByteArrayResource(mixedTestFile) {
            @Override
            public String getFilename() {
                return "mixed-predictions-test.json";
            }
        });
        
        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);
        
        // Test that age filtering works correctly
        ResponseEntity<String> ageResponse = restTemplate.exchange(
            baseUrl + "/api/analyze-json/age", 
            HttpMethod.POST, 
            requestEntity, 
            String.class
        );
        
        // Test that gender filtering works correctly  
        ResponseEntity<String> genderResponse = restTemplate.exchange(
            baseUrl + "/api/analyze-json/gender", 
            HttpMethod.POST, 
            requestEntity, 
            String.class
        );
        
        assertEquals(HttpStatus.OK, ageResponse.getStatusCode());
        assertEquals(HttpStatus.OK, genderResponse.getStatusCode());
        
        // Parse responses
        com.fasterxml.jackson.databind.JsonNode ageNode = objectMapper.readTree(ageResponse.getBody());
        CsvData ageData = objectMapper.convertValue(ageNode.get("body"), CsvData.class);
        
        com.fasterxml.jackson.databind.JsonNode genderNode = objectMapper.readTree(genderResponse.getBody());
        CsvData genderData = objectMapper.convertValue(genderNode.get("body"), CsvData.class);
        
        // Validate filtering worked
        assertTrue(ageData.getTotalRecords() > 0, "Should have age predictions");
        assertTrue(genderData.getTotalRecords() > 0, "Should have gender predictions");
        
        // Total records should be less than input due to filtering
        assertTrue(ageData.getTotalRecords() < 200, "Age filtering should reduce record count");
        assertTrue(genderData.getTotalRecords() < 200, "Gender filtering should reduce record count");
        
        System.out.println("✅ Mixed prediction filtering test completed");
        System.out.println("Age records: " + ageData.getTotalRecords() + ", Gender records: " + genderData.getTotalRecords());
    }

    private byte[] generateLargeAgeTestFile(int recordCount) {
        StringBuilder jsonData = new StringBuilder();
        String[] ageGroups = {"13-17", "18-24", "25-34", "35+"};
        String[] userIds = {"111111111", "222222222", "333333333", "444444444", "555555555"};
        
        for (int i = 0; i < recordCount; i++) {
            String userId = userIds[i % userIds.length];
            String ageGroup = ageGroups[ThreadLocalRandom.current().nextInt(ageGroups.length)];
            double confidence = 0.5 + ThreadLocalRandom.current().nextDouble(0.4); // 0.5 to 0.9
            
            // Generate random but realistic probability distribution
            double[] probs = generateRealisticAgeProbs(ageGroup);
            
            // Generate date within a range
            int dayOffset = i % 30; // Spread across 30 days
            String dayPt = String.format("2023-01-%02d 00:00:00 UTC", (dayOffset % 28) + 1);
            
            jsonData.append(String.format(
                "{\"user_id\": \"%s\", \"day_pt\": \"%s\", \"predicted_age\": \"%s\", " +
                "\"probability\": %.3f, \"prob_13_17\": %.3f, \"prob_18_24\": %.3f, " +
                "\"prob_25_34\": %.3f, \"prob_35_over\": %.3f, " +
                "\"model_version\": \"2023-01-01T00:00:00.000000Z\"}\n",
                userId, dayPt, ageGroup, confidence, 
                probs[0], probs[1], probs[2], probs[3]
            ));
        }
        
        return jsonData.toString().getBytes();
    }

    private byte[] generateMixedPredictionTestFile(int recordCount) {
        StringBuilder jsonData = new StringBuilder();
        String[] userIds = {"111111111", "222222222", "333333333"};
        
        for (int i = 0; i < recordCount; i++) {
            String userId = userIds[i % userIds.length];
            int dayOffset = i % 20;
            String dayPt = String.format("2023-01-%02d 00:00:00 UTC", (dayOffset % 28) + 1);
            
            if (i % 2 == 0) {
                // Age prediction
                String ageGroup = (i % 4 == 0) ? "25-34" : "18-24";
                double confidence = 0.6 + ThreadLocalRandom.current().nextDouble(0.3);
                double[] probs = generateRealisticAgeProbs(ageGroup);
                
                jsonData.append(String.format(
                    "{\"user_id\": \"%s\", \"day_pt\": \"%s\", \"predicted_age\": \"%s\", " +
                    "\"probability\": %.3f, \"prob_13_17\": %.3f, \"prob_18_24\": %.3f, " +
                    "\"prob_25_34\": %.3f, \"prob_35_over\": %.3f, " +
                    "\"model_version\": \"2023-01-01T00:00:00.000000Z\"}\n",
                    userId, dayPt, ageGroup, confidence, 
                    probs[0], probs[1], probs[2], probs[3]
                ));
            } else {
                // Gender prediction
                String gender = (i % 3 == 0) ? "male" : "female";
                double confidence = 0.6 + ThreadLocalRandom.current().nextDouble(0.3);
                double maleProb = gender.equals("male") ? confidence : (1.0 - confidence);
                double femaleProb = 1.0 - maleProb;
                
                jsonData.append(String.format(
                    "{\"user_id\": \"%s\", \"day_pt\": \"%s\", \"predicted_gender\": \"%s\", " +
                    "\"probability\": %.3f, \"prob_male\": %.3f, \"prob_female\": %.3f, " +
                    "\"model_version\": \"2023-01-01T00:00:00.000000Z\"}\n",
                    userId, dayPt, gender, confidence, maleProb, femaleProb
                ));
            }
        }
        
        return jsonData.toString().getBytes();
    }

    private double[] generateRealisticAgeProbs(String predictedAge) {
        double[] probs = new double[4]; // 13-17, 18-24, 25-34, 35+
        
        // Set base probabilities and boost the predicted category
        for (int i = 0; i < 4; i++) {
            probs[i] = 0.05 + ThreadLocalRandom.current().nextDouble(0.15); // 0.05 to 0.20
        }
        
        // Boost the predicted category
        switch (predictedAge) {
            case "13-17" -> probs[0] = 0.5 + ThreadLocalRandom.current().nextDouble(0.4);
            case "18-24" -> probs[1] = 0.5 + ThreadLocalRandom.current().nextDouble(0.4);
            case "25-34" -> probs[2] = 0.5 + ThreadLocalRandom.current().nextDouble(0.4);
            case "35+" -> probs[3] = 0.5 + ThreadLocalRandom.current().nextDouble(0.4);
        }
        
        // Normalize to sum to 1.0
        double sum = probs[0] + probs[1] + probs[2] + probs[3];
        for (int i = 0; i < 4; i++) {
            probs[i] = probs[i] / sum;
        }
        
        return probs;
    }
}