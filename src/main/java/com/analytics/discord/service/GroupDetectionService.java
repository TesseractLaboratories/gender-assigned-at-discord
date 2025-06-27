package com.analytics.discord.service;

import com.analytics.discord.model.GroupInfo;
import com.analytics.discord.model.PredictionRecord;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class GroupDetectionService {
    
    public GroupInfo detectGroups(List<PredictionRecord> records) {
        List<String> uniqueGroups = records.stream()
                .map(PredictionRecord::getPredictionType)
                .distinct()
                .sorted()
                .collect(Collectors.toList());
        
        return new GroupInfo(uniqueGroups, records.size());
    }
}