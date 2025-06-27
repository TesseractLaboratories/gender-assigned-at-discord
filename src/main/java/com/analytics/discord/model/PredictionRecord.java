package com.analytics.discord.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.apache.commons.lang3.StringUtils;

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
            
            if (StringUtils.startsWith(key, "predicted_")) {
                this.predictionType = StringUtils.removeStart(key, "predicted_");
                this.predictionValue = value.asText();
            } else if (StringUtils.startsWith(key, "prob_")) {
                String probKey = StringUtils.removeStart(key, "prob_");
                this.probabilities.put(probKey, value.asDouble());
            }
        });
    }
}