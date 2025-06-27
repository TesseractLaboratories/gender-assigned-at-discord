package com.analytics.discord.model;

import java.util.List;

public record GroupInfo(
    List<String> availableGroups,
    int totalRecords
) {
}