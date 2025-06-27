package com.analytics.discord.model;

import java.util.Map;

public record CsvOutputRecord(
    String dayPt,
    String prediction, 
    Double predictionConfidence,
    Map<String, Double> probabilities,
    String modelVersion,
    String userId
) {
}