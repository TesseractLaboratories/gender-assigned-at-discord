package com.analytics.discord.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class GroupInfo {
    
    private List<String> availableGroups;
    private int totalRecords;
}