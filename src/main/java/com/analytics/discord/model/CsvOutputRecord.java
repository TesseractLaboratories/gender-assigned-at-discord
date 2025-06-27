package com.analytics.discord.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CsvOutputRecord {
    
    private String dayPt;
    private String prediction;
    private Double predictionConfidence;
    private Map<String, Double> probabilities;
    private String modelVersion;
    private String userId;
}