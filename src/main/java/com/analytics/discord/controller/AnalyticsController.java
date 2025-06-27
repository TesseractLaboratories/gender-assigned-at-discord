package com.analytics.discord.controller;

import com.analytics.discord.model.GroupInfo;
import com.analytics.discord.model.PredictionRecord;
import com.analytics.discord.service.CsvGenerationService;
import com.analytics.discord.service.FileProcessingService;
import com.analytics.discord.service.GroupDetectionService;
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
                return ResponseEntity.badRequest().build();
            }
            
            List<PredictionRecord> records = fileProcessingService.parseFile(file);
            GroupInfo groupInfo = groupDetectionService.detectGroups(records);
            
            return ResponseEntity.ok(groupInfo);
            
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
    
    @PostMapping("/analyze/{group}")
    public ResponseEntity<String> analyzePredictions(
            @PathVariable String group,
            @RequestParam("file") MultipartFile file) {
        
        try {
            if (file.isEmpty()) {
                return ResponseEntity.badRequest().body("File is empty");
            }
            
            List<PredictionRecord> allRecords = fileProcessingService.parseFile(file);
            List<PredictionRecord> filteredRecords = fileProcessingService.filterByGroup(allRecords, group);
            
            if (CollectionUtils.isEmpty(filteredRecords)) {
                return ResponseEntity.badRequest()
                        .body(StringUtils.join("No records found for prediction group: ", group));
            }
            
            String csvContent = csvGenerationService.generateCsv(filteredRecords);
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.TEXT_PLAIN);
            String filename = StringUtils.join(group, "_predictions.csv");
            headers.setContentDispositionFormData("attachment", filename);
            
            return ResponseEntity.ok()
                    .headers(headers)
                    .body(csvContent);
                    
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error processing file: " + e.getMessage());
        }
    }
    
    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Discord Analytics API is running");
    }
}