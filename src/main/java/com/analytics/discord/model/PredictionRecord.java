package com.analytics.discord.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.HashMap;
import java.util.Map;

@Data
@NoArgsConstructor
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
}