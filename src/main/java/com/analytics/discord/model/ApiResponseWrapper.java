package com.analytics.discord.model;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiResponseWrapper<T> {
    
    private boolean success;
    
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private T body;
    
    private int code;
    
    @JsonInclude(JsonInclude.Include.NON_EMPTY)
    private List<String> messages;
    
    // Convenience constructors for common cases
    public static <T> ApiResponseWrapper<T> ok(T body) {
        return new ApiResponseWrapper<>(true, body, 200, null);
    }
    
    public static <T> ApiResponseWrapper<T> success(T body, int code) {
        return new ApiResponseWrapper<>(true, body, code, null);
    }
    
    public static <T> ApiResponseWrapper<T> error(int code, List<String> messages) {
        return new ApiResponseWrapper<>(false, null, code, messages);
    }
    
    public static <T> ApiResponseWrapper<T> error(int code, String message) {
        return new ApiResponseWrapper<>(false, null, code, List.of(message));
    }
    
    public static <T> ApiResponseWrapper<T> of(int code, T body, List<String> messages) {
        boolean isSuccess = code >= 200 && code < 300;
        return new ApiResponseWrapper<>(isSuccess, body, code, messages);
    }
}