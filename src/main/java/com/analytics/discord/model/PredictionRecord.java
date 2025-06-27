package com.analytics.discord.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.util.HashMap;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public class PredictionRecord {
    
    @JsonProperty("user_id")
    private String userId;
    
    @JsonProperty("day_pt")
    private String dayPt;
    
    @JsonProperty("model_version")
    private String modelVersion;
    
    @JsonProperty("probability")
    private Double probability;
    
    private String predictionType;
    private String predictionValue;
    private Map<String, Double> probabilities = new HashMap<>();
    
    public PredictionRecord() {}
    
    public void setPredictionFields(JsonNode jsonNode) {
        ObjectMapper mapper = new ObjectMapper();
        
        jsonNode.fields().forEachRemaining(entry -> {
            String key = entry.getKey();
            JsonNode value = entry.getValue();
            
            if (key.startsWith("predicted_")) {
                this.predictionType = key.substring("predicted_".length());
                this.predictionValue = value.asText();
            } else if (key.startsWith("prob_")) {
                String probKey = key.substring("prob_".length());
                this.probabilities.put(probKey, value.asDouble());
            }
        });
    }
    
    public String getUserId() {
        return userId;
    }
    
    public void setUserId(String userId) {
        this.userId = userId;
    }
    
    public String getDayPt() {
        return dayPt;
    }
    
    public void setDayPt(String dayPt) {
        this.dayPt = dayPt;
    }
    
    public String getModelVersion() {
        return modelVersion;
    }
    
    public void setModelVersion(String modelVersion) {
        this.modelVersion = modelVersion;
    }
    
    public Double getProbability() {
        return probability;
    }
    
    public void setProbability(Double probability) {
        this.probability = probability;
    }
    
    public String getPredictionType() {
        return predictionType;
    }
    
    public void setPredictionType(String predictionType) {
        this.predictionType = predictionType;
    }
    
    public String getPredictionValue() {
        return predictionValue;
    }
    
    public void setPredictionValue(String predictionValue) {
        this.predictionValue = predictionValue;
    }
    
    public Map<String, Double> getProbabilities() {
        return probabilities;
    }
    
    public void setProbabilities(Map<String, Double> probabilities) {
        this.probabilities = probabilities;
    }
}