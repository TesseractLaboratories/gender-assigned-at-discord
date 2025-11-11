package com.analytics.discord.controller;

import com.analytics.discord.config.AnalyticsConstants;
import com.analytics.discord.model.ApiResponseWrapper;
import com.analytics.discord.model.GroupInfo;
import com.analytics.discord.model.PredictionRecord;
import com.analytics.discord.model.CsvData;
import com.analytics.discord.service.CsvGenerationService;
import com.analytics.discord.service.FileProcessingService;
import com.analytics.discord.service.GroupDetectionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.collections4.CollectionUtils;
import org.apache.commons.lang3.StringUtils;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.Valid;

import java.util.List;
import java.util.Optional;

@Slf4j
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AnalyticsController {
    
    private final FileProcessingService fileProcessingService;
    private final GroupDetectionService groupDetectionService;
    private final CsvGenerationService csvGenerationService;
    
    @PostMapping("/groups")
    public ResponseEntity<ApiResponseWrapper<GroupInfo>> detectGroups(
            @RequestParam("file") MultipartFile file) {
        try {
            validateFile(file);
            
            log.info("Processing file for group detection: {} (size: {} bytes)", file.getOriginalFilename(), file.getSize());
            
            List<PredictionRecord> records = fileProcessingService.parseFile(file);
            GroupInfo groupInfo = groupDetectionService.detectGroups(records);
            
            return ok(groupInfo);
            
        } catch (IllegalArgumentException e) {
            return clientError(e.getMessage());
        } catch (Exception e) {
            log.error(AnalyticsConstants.FILE_PROCESSING_ERROR_TEMPLATE, e.getMessage(), e);
            return serverError("Internal server error processing file");
        }
    }
    
    @PostMapping("/analyze/{group}")
    public ResponseEntity<?> analyzePredictions(
            @PathVariable @NotBlank @Pattern(regexp = "^[a-zA-Z_]+$", message = "Group must contain only letters and underscores") String group,
            @RequestParam("file") MultipartFile file) {
        
        try {
            validateFile(file);
            
            log.info("Processing file for group analysis: {} - {} (size: {} bytes)", group, file.getOriginalFilename(), file.getSize());
            
            List<PredictionRecord> allRecords = fileProcessingService.parseFile(file);
            List<PredictionRecord> filteredRecords = fileProcessingService.filterByGroup(allRecords, group);
            
            if (CollectionUtils.isEmpty(filteredRecords)) {
                log.warn(AnalyticsConstants.NO_RECORDS_ERROR_TEMPLATE, group);
                return clientError(String.format(AnalyticsConstants.NO_RECORDS_ERROR_TEMPLATE, group));
            }
            
            // Use unified pipeline - generate CsvData then convert to CSV string
            CsvData csvData = csvGenerationService.generateCsvData(filteredRecords, group);
            String csvContent = csvGenerationService.convertCsvDataToCsvString(csvData);
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.TEXT_PLAIN);
            String filename = csvData.getFilename();
            headers.setContentDispositionFormData("attachment", filename);
            
            return ResponseEntity.ok()
                    .headers(headers)
                    .body(csvContent);
                    
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(ApiResponseWrapper.error(HttpStatus.BAD_REQUEST.value(), e.getMessage()));
        } catch (Exception e) {
            log.error(AnalyticsConstants.FILE_PROCESSING_ERROR_TEMPLATE, e.getMessage(), e);
            return serverError(String.format(AnalyticsConstants.FILE_PROCESSING_ERROR_TEMPLATE, e.getMessage()));
        }
    }
    
    @PostMapping("/analyze-json/{group}")
    public ResponseEntity<ApiResponseWrapper<CsvData>> analyzePredictionsAsJson(
            @PathVariable @NotBlank @Pattern(regexp = "^[a-zA-Z_]+$", message = "Group must contain only letters and underscores") String group,
            @RequestParam("file") MultipartFile file) {
        
        try {
            validateFile(file);
            
            log.info("Processing file for JSON analysis: {} - {} (size: {} bytes)", group, file.getOriginalFilename(), file.getSize());
            
            List<PredictionRecord> allRecords = fileProcessingService.parseFile(file);
            List<PredictionRecord> filteredRecords = fileProcessingService.filterByGroup(allRecords, group);
            
            if (CollectionUtils.isEmpty(filteredRecords)) {
                log.warn(AnalyticsConstants.NO_RECORDS_ERROR_TEMPLATE, group);
                return clientError(String.format(AnalyticsConstants.NO_RECORDS_ERROR_TEMPLATE, group));
            }
            
            CsvData csvData = csvGenerationService.generateCsvData(filteredRecords, group);
            return ok(csvData);
                    
        } catch (IllegalArgumentException e) {
            return clientError(e.getMessage());
        } catch (Exception e) {
            log.error(AnalyticsConstants.FILE_PROCESSING_ERROR_TEMPLATE, e.getMessage(), e);
            return serverError(String.format(AnalyticsConstants.FILE_PROCESSING_ERROR_TEMPLATE, e.getMessage()));
        }
    }
    
    @GetMapping("/health")
    public ResponseEntity<ApiResponseWrapper<String>> health() {
        return ok(AnalyticsConstants.HEALTH_RESPONSE);
    }
    
    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            log.warn("Empty or null file uploaded");
            throw new IllegalArgumentException(AnalyticsConstants.EMPTY_FILE_ERROR);
        }
        
        String filename = file.getOriginalFilename();
        if (filename == null || !filename.toLowerCase().endsWith(".json")) {
            log.warn("Invalid file type uploaded: {}", filename);
            throw new IllegalArgumentException("File must be a JSON file");
        }
        
        if (file.getSize() > 100 * 1024 * 1024) { // 100MB limit
            log.warn("File too large: {} bytes", file.getSize());
            throw new IllegalArgumentException("File size must be less than 100MB");
        }
    }
    
    // Response helper methods
    private <T> ResponseEntity<ApiResponseWrapper<T>> ok(T body) {
        return ResponseEntity.ok(ApiResponseWrapper.ok(body));
    }
    
    private <T> ResponseEntity<ApiResponseWrapper<T>> clientError(String message) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponseWrapper.error(HttpStatus.BAD_REQUEST.value(), message));
    }
    
    private <T> ResponseEntity<ApiResponseWrapper<T>> serverError(String message) {
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiResponseWrapper.error(HttpStatus.INTERNAL_SERVER_ERROR.value(), message));
    }
}