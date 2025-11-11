package com.analytics.discord.exception;

import com.analytics.discord.model.ApiResponseWrapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.UUID;

/**
 * Global exception handler for Discord Analytics API
 * Provides centralized error handling with consistent response format
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiResponseWrapper<Void>> handleMaxUploadSizeExceeded(
            MaxUploadSizeExceededException ex) {
        
        String correlationId = generateCorrelationId();
        log.error("File upload size exceeded - Correlation ID: {}", correlationId, ex);
        
        return ResponseEntity.badRequest()
            .body(ApiResponseWrapper.error(
                HttpStatus.BAD_REQUEST.value(),
                List.of("File size exceeds maximum allowed size (100MB)")
            ));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiResponseWrapper<Void>> handleIllegalArgument(
            IllegalArgumentException ex) {
        
        String correlationId = generateCorrelationId();
        log.error("Invalid argument provided - Correlation ID: {}", correlationId, ex);
        
        return ResponseEntity.badRequest()
            .body(ApiResponseWrapper.error(
                HttpStatus.BAD_REQUEST.value(),
                List.of("Invalid request: " + ex.getMessage())
            ));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ApiResponseWrapper<Void>> handleIllegalState(
            IllegalStateException ex) {
        
        String correlationId = generateCorrelationId();
        log.error("Illegal state encountered - Correlation ID: {}", correlationId, ex);
        
        return ResponseEntity.internalServerError()
            .body(ApiResponseWrapper.error(
                HttpStatus.INTERNAL_SERVER_ERROR.value(),
                List.of("Processing error occurred")
            ));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponseWrapper<Void>> handleGenericException(
            Exception ex) {
        
        String correlationId = generateCorrelationId();
        log.error("Unexpected error occurred - Correlation ID: {}", correlationId, ex);
        
        return ResponseEntity.internalServerError()
            .body(ApiResponseWrapper.error(
                HttpStatus.INTERNAL_SERVER_ERROR.value(),
                List.of("An unexpected error occurred")
            ));
    }

    /**
     * Generate a correlation ID for tracking errors across logs
     */
    private String generateCorrelationId() {
        String correlationId = UUID.randomUUID().toString().substring(0, 8);
        
        // Add to MDC for consistent logging
        org.slf4j.MDC.put("correlationId", correlationId);
        
        // Log request details if available
        try {
            ServletRequestAttributes attributes = 
                (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attributes != null) {
                HttpServletRequest request = attributes.getRequest();
                log.debug("Request details - Method: {}, URI: {}, Correlation ID: {}", 
                    request.getMethod(), request.getRequestURI(), correlationId);
            }
        } catch (Exception e) {
            // Don't let correlation ID generation fail the error handling
            log.debug("Could not retrieve request details for correlation ID: {}", correlationId);
        }
        
        return correlationId;
    }
}