package com.analytics.discord.model;

import com.analytics.discord.config.AnalyticsConstants;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.apache.commons.lang3.ObjectUtils;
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
        if (jsonNode == null) {
            return;
        }
        
        jsonNode.fields().forEachRemaining(entry -> {
            String key = entry.getKey();
            JsonNode value = entry.getValue();
            
            if (ObjectUtils.allNotNull(key, value)) {
                if (StringUtils.startsWith(key, AnalyticsConstants.PREDICTED_PREFIX)) {
                    this.predictionType = StringUtils.removeStart(key, AnalyticsConstants.PREDICTED_PREFIX);
                    this.predictionValue = value.asText();
                } else if (StringUtils.startsWith(key, AnalyticsConstants.PROBABILITY_PREFIX)) {
                    String probKey = StringUtils.removeStart(key, AnalyticsConstants.PROBABILITY_PREFIX);
                    if (value.isNumber()) {
                        this.probabilities.put(probKey, value.asDouble());
                    }
                }
            }
        });
    }
}