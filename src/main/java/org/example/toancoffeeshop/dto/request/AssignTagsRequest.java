package org.example.toancoffeeshop.dto.request;

import lombok.*;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AssignTagsRequest {
    private List<String> tagIds;
}
