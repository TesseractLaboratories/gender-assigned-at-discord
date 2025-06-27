package com.analytics.discord.service;

import com.analytics.discord.model.PredictionRecord;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.commons.io.IOUtils;
import org.apache.commons.io.LineIterator;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

@Service
public class FileProcessingService {
    
    private final ObjectMapper objectMapper = new ObjectMapper();
    
    public List<PredictionRecord> parseFile(MultipartFile file) throws IOException {
        List<PredictionRecord> records = new ArrayList<>();
        
        try (LineIterator it = IOUtils.lineIterator(file.getInputStream(), StandardCharsets.UTF_8)) {
            while (it.hasNext()) {
                String line = StringUtils.trimToEmpty(it.nextLine());
                if (StringUtils.isNotBlank(line) && StringUtils.contains(line, "predicted_")) {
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