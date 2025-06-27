package com.analytics.discord.model;

import java.util.Map;

public class CsvOutputRecord {
    
    private String dayPt;
    private String prediction;
    private Double predictionConfidence;
    private Map<String, Double> probabilities;
    private String modelVersion;
    private String userId;
    
    public CsvOutputRecord() {}
    
    public CsvOutputRecord(String dayPt, String prediction, Double predictionConfidence, 
                          Map<String, Double> probabilities, String modelVersion, String userId) {
        this.dayPt = dayPt;
        this.prediction = prediction;
        this.predictionConfidence = predictionConfidence;
        this.probabilities = probabilities;
        this.modelVersion = modelVersion;
        this.userId = userId;
    }
    
    public String getDayPt() {
        return dayPt;
    }
    
    public void setDayPt(String dayPt) {
        this.dayPt = dayPt;
    }
    
    public String getPrediction() {
        return prediction;
    }
    
    public void setPrediction(String prediction) {
        this.prediction = prediction;
    }
    
    public Double getPredictionConfidence() {
        return predictionConfidence;
    }
    
    public void setPredictionConfidence(Double predictionConfidence) {
        this.predictionConfidence = predictionConfidence;
    }
    
    public Map<String, Double> getProbabilities() {
        return probabilities;
    }
    
    public void setProbabilities(Map<String, Double> probabilities) {
        this.probabilities = probabilities;
    }
    
    public String getModelVersion() {
        return modelVersion;
    }
    
    public void setModelVersion(String modelVersion) {
        this.modelVersion = modelVersion;
    }
    
    public String getUserId() {
        return userId;
    }
    
    public void setUserId(String userId) {
        this.userId = userId;
    }
}