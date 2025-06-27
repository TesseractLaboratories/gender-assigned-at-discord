package com.analytics.discord.service;

import com.analytics.discord.model.PredictionRecord;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.List;

@Service
public class FileProcessingService {
    
    private final ObjectMapper objectMapper = new ObjectMapper();
    
    public List<PredictionRecord> parseFile(MultipartFile file) throws IOException {
        List<PredictionRecord> records = new ArrayList<>();
        
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(file.getInputStream()))) {
            String line;
            while ((line = reader.readLine()) != null) {
                line = line.trim();
                if (!line.isEmpty() && line.contains("predicted_")) {
                    try {
                        JsonNode jsonNode = objectMapper.readTree(line);
                        PredictionRecord record = objectMapper.treeToValue(jsonNode, PredictionRecord.class);
                        record.setPredictionFields(jsonNode);
                        records.add(record);
                    } catch (Exception e) {
                        System.err.println("Failed to parse line: " + line + " - " + e.getMessage());
                    }
                }
            }
        }
        
        return records;
    }
    
    public List<PredictionRecord> filterByGroup(List<PredictionRecord> records, String group) {
        return records.stream()
                .filter(record -> group.equals(record.getPredictionType()))
                .toList();
    }
}