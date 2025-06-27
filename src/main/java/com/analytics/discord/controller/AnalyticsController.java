package com.analytics.discord.controller;

import com.analytics.discord.config.AnalyticsConstants;
import com.analytics.discord.model.GroupInfo;
import com.analytics.discord.model.PredictionRecord;
import com.analytics.discord.service.CsvGenerationService;
import com.analytics.discord.service.FileProcessingService;
import com.analytics.discord.service.GroupDetectionService;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.collections4.CollectionUtils;
import org.apache.commons.lang3.StringUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api")
public class AnalyticsController {
    
    @Autowired
    private FileProcessingService fileProcessingService;
    
    @Autowired
    private GroupDetectionService groupDetectionService;
    
    @Autowired
    private CsvGenerationService csvGenerationService;
    
    @PostMapping("/groups")
    public ResponseEntity<GroupInfo> detectGroups(@RequestParam("file") MultipartFile file) {
        try {
            if (file.isEmpty()) {
                log.warn("Empty file uploaded for group detection");
                return ResponseEntity.badRequest().build();
            }
            
            log.info("Processing file for group detection: {} (size: {} bytes)", file.getOriginalFilename(), file.getSize());
            
            List<PredictionRecord> records = fileProcessingService.parseFile(file);
            GroupInfo groupInfo = groupDetectionService.detectGroups(records);
            
            return ResponseEntity.ok(groupInfo);
            
        } catch (Exception e) {
            log.error(AnalyticsConstants.FILE_PROCESSING_ERROR_TEMPLATE, e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
    
    @PostMapping("/analyze/{group}")
    public ResponseEntity<String> analyzePredictions(
            @PathVariable String group,
            @RequestParam("file") MultipartFile file) {
        
        try {
            if (file.isEmpty()) {
                log.warn("Empty file uploaded for analysis of group: {}", group);
                return ResponseEntity.badRequest().body(AnalyticsConstants.EMPTY_FILE_ERROR);
            }
            
            log.info("Processing file for group analysis: {} - {} (size: {} bytes)", group, file.getOriginalFilename(), file.getSize());
            
            List<PredictionRecord> allRecords = fileProcessingService.parseFile(file);
            List<PredictionRecord> filteredRecords = fileProcessingService.filterByGroup(allRecords, group);
            
            if (CollectionUtils.isEmpty(filteredRecords)) {
                log.warn(AnalyticsConstants.NO_RECORDS_ERROR_TEMPLATE, group);
                return ResponseEntity.badRequest()
                        .body(String.format(AnalyticsConstants.NO_RECORDS_ERROR_TEMPLATE, group));
            }
            
            String csvContent = csvGenerationService.generateCsv(filteredRecords);
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.TEXT_PLAIN);
            String filename = group + AnalyticsConstants.CSV_EXTENSION;
            headers.setContentDispositionFormData("attachment", filename);
            
            return ResponseEntity.ok()
                    .headers(headers)
                    .body(csvContent);
                    
        } catch (Exception e) {
            log.error(AnalyticsConstants.FILE_PROCESSING_ERROR_TEMPLATE, e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(String.format(AnalyticsConstants.FILE_PROCESSING_ERROR_TEMPLATE, e.getMessage()));
        }
    }
    
    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok(AnalyticsConstants.HEALTH_RESPONSE);
    }
}