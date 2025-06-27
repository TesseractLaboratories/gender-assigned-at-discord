package com.analytics.discord.service;

import com.analytics.discord.model.GroupInfo;
import com.analytics.discord.model.PredictionRecord;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.collections4.CollectionUtils;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;
import java.util.Objects;

@Slf4j
@Service
public class GroupDetectionService {
    
    public GroupInfo detectGroups(List<PredictionRecord> records) {
        if (CollectionUtils.isEmpty(records)) {
            log.info("No records provided for group detection");
            return new GroupInfo(Collections.emptyList(), 0);
        }
        
        log.info("Detecting groups from {} records", records.size());
        
        List<String> uniqueGroups = records.stream()
                .map(PredictionRecord::getPredictionType)
                .filter(Objects::nonNull)
                .distinct()
                .sorted()
                .toList();
        
        log.info("Found {} unique prediction groups: {}", uniqueGroups.size(), uniqueGroups);
        return new GroupInfo(uniqueGroups, records.size());
    }
}