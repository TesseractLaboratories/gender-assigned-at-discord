package com.analytics.discord.service;

import com.analytics.discord.config.AnalyticsConstants;
import com.analytics.discord.model.PredictionRecord;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.io.IOUtils;
import org.apache.commons.io.LineIterator;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
public class FileProcessingService {
    
    private final ObjectMapper objectMapper = new ObjectMapper();
    
    public List<PredictionRecord> parseFile(MultipartFile file) throws IOException {
        List<PredictionRecord> records = new ArrayList<>();
        
        log.info("Starting to parse file: {} (size: {} bytes)", file.getOriginalFilename(), file.getSize());
        int processedLines = 0;
        int successfulRecords = 0;
        
        try (LineIterator it = IOUtils.lineIterator(file.getInputStream(), StandardCharsets.UTF_8)) {
            while (it.hasNext()) {
                processedLines++;
                String line = StringUtils.trimToEmpty(it.nextLine());
                
                if (StringUtils.isNotBlank(line) && StringUtils.contains(line, AnalyticsConstants.PREDICTED_PREFIX)) {
                    try {
                        JsonNode jsonNode = objectMapper.readTree(line);
                        PredictionRecord record = objectMapper.treeToValue(jsonNode, PredictionRecord.class);
                        record.setPredictionFields(jsonNode);
                        records.add(record);
                        successfulRecords++;
                    } catch (Exception e) {
                        log.warn(AnalyticsConstants.JSON_PARSE_ERROR_TEMPLATE, e.getMessage(), e);
                        if (log.isDebugEnabled()) {
                            log.debug("Failed line content: {}", line);
                        }
                    }
                }
            }
        }
        
        log.info("File parsing completed. Processed {} lines, successfully parsed {} records", 
                processedLines, successfulRecords);
        
        return records;
    }
    
    public List<PredictionRecord> filterByGroup(List<PredictionRecord> records, String group) {
        return records.stream()
                .filter(record -> group.equals(record.getPredictionType()))
                .toList();
    }
}