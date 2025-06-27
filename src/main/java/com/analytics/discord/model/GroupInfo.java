package com.analytics.discord.model;

import java.util.List;

public class GroupInfo {
    
    private List<String> availableGroups;
    private int totalRecords;
    
    public GroupInfo() {}
    
    public GroupInfo(List<String> availableGroups, int totalRecords) {
        this.availableGroups = availableGroups;
        this.totalRecords = totalRecords;
    }
    
    public List<String> getAvailableGroups() {
        return availableGroups;
    }
    
    public void setAvailableGroups(List<String> availableGroups) {
        this.availableGroups = availableGroups;
    }
    
    public int getTotalRecords() {
        return totalRecords;
    }
    
    public void setTotalRecords(int totalRecords) {
        this.totalRecords = totalRecords;
    }
}