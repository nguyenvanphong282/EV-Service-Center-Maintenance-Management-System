package spring.api.staffservice.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import spring.api.staffservice.domain.Part;
import spring.api.staffservice.service.PartService;

import java.util.List;
import java.util.Map;

/**
 * Controller quản lý các API endpoints liên quan đến phụ tùng (Parts)
 * Cung cấp các chức năng CRUD và quản lý tồn kho cho phụ tùng
 */
@RestController
@RequestMapping(value = "/api/staff/parts", produces = "application/json;charset=UTF-8")
@RequiredArgsConstructor
@Slf4j
// CORS được xử lý bởi API Gateway
public class PartController {
    private final PartService partService;

    /**
     * Lấy danh sách tất cả phụ tùng
     */
    @GetMapping
    public ResponseEntity<List<Part>> getAllParts() {
        log.info("GET /api/staff/parts - Fetching all parts");
        return ResponseEntity.ok(partService.getAllParts());
    }

    /**
     * Lấy thông tin phụ tùng theo ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<Part> getPartById(@PathVariable Long id) {
        log.info("GET /api/staff/parts/{} - Fetching part", id);
        return ResponseEntity.ok(partService.getPartById(id));
    }

    /**
     * Tìm phụ tùng theo mã code
     */
    @GetMapping("/code/{code}")
    public ResponseEntity<Part> getPartByCode(@PathVariable String code) {
        log.info("GET /api/staff/parts/code/{} - Fetching part by code", code);
        return ResponseEntity.ok(partService.getPartByCode(code));
    }

    /**
     * Lấy danh sách phụ tùng theo danh mục (category)
     */
    @GetMapping("/category/{category}")
    public ResponseEntity<List<Part>> getPartsByCategory(@PathVariable String category) {
        log.info("GET /api/staff/parts/category/{} - Fetching parts by category", category);
        return ResponseEntity.ok(partService.getPartsByCategory(category));
    }

    /**
     * Lấy danh sách phụ tùng phù hợp cho một loại dịch vụ cụ thể
     */
    @GetMapping("/for-service/{serviceCategory}")
    public ResponseEntity<List<Part>> getPartsForService(@PathVariable String serviceCategory) {
        log.info("GET /api/staff/parts/for-service/{} - Fetching parts relevant for service", serviceCategory);
        List<Part> parts = partService.getPartsForService(serviceCategory);

        // Sửa lỗi encoding cho tên phụ tùng
        parts.forEach(part -> {
            if (part.getName() != null) {
                String name = part.getName();
                // Nếu tên có vấn đề về encoding, thử sửa nó
                if (name.contains("Ã") || name.contains("áº") || name.contains("Æ°") || name.contains("???")) {
                    try {
                        byte[] bytes = new byte[name.length()];
                        for (int i = 0; i < name.length(); i++) {
                            bytes[i] = (byte) (name.charAt(i) & 0xFF);
                        }
                        String decoded = new String(bytes, java.nio.charset.StandardCharsets.UTF_8);
                        part.setName(decoded);
                        log.debug("Fixed encoding for part name: {} -> {}", name, decoded);
                    } catch (Exception e) {
                        // Nếu decode thất bại, giữ nguyên giá trị gốc
                        log.warn("Failed to decode part name: {}", name);
                    }
                }
            }
            // Cũng sửa mô tả nếu cần
            if (part.getDescription() != null) {
                String desc = part.getDescription();
                if (desc.contains("Ã") || desc.contains("áº") || desc.contains("Æ°") || desc.contains("???")) {
                    try {
                        byte[] bytes = new byte[desc.length()];
                        for (int i = 0; i < desc.length(); i++) {
                            bytes[i] = (byte) (desc.charAt(i) & 0xFF);
                        }
                        String decoded = new String(bytes, java.nio.charset.StandardCharsets.UTF_8);
                        part.setDescription(decoded);
                    } catch (Exception e) {
                        log.warn("Failed to decode part description: {}", desc);
                    }
                }
            }
        });

        return ResponseEntity.ok(parts);
    }

    /**
     * Lấy danh sách phụ tùng sắp hết hàng (tồn kho thấp)
     */
    @GetMapping("/low-stock")
    public ResponseEntity<List<Part>> getLowStockParts() {
        log.info("GET /api/staff/parts/low-stock - Fetching low stock parts");
        return ResponseEntity.ok(partService.getLowStockParts());
    }

    /**
     * Lấy danh sách phụ tùng đã hết hàng
     */
    @GetMapping("/out-of-stock")
    public ResponseEntity<List<Part>> getOutOfStockParts() {
        log.info("GET /api/staff/parts/out-of-stock - Fetching out of stock parts");
        return ResponseEntity.ok(partService.getOutOfStockParts());
    }

    /**
     * Tạo phụ tùng mới
     */
    @PostMapping
    public ResponseEntity<Part> createPart(@RequestBody Part part) {
        log.info("POST /api/staff/parts - Creating new part: {}", part.getName());
        Part created = partService.createPart(part);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /**
     * Cập nhật thông tin phụ tùng
     */
    @PutMapping("/{id}")
    public ResponseEntity<Part> updatePart(@PathVariable Long id, @RequestBody Part part) {
        log.info("PUT /api/staff/parts/{} - Updating part", id);
        return ResponseEntity.ok(partService.updatePart(id, part));
    }

    /**
     * Cập nhật số lượng tồn kho của phụ tùng (đặt giá trị tuyệt đối)
     */
    @PatchMapping("/{id}/stock")
    public ResponseEntity<Part> updateStock(
            @PathVariable Long id,
            @RequestBody Map<String, Integer> request) {
        log.info("PATCH /api/staff/parts/{}/stock - Updating stock", id);
        Integer newQuantity = request.get("quantity");
        return ResponseEntity.ok(partService.updateStock(id, newQuantity));
    }

    /**
     * Điều chỉnh số lượng tồn kho (tăng hoặc giảm)
     */
    @PatchMapping("/{id}/adjust-stock")
    public ResponseEntity<Part> adjustStock(
            @PathVariable Long id,
            @RequestBody Map<String, Integer> request) {
        log.info("PATCH /api/staff/parts/{}/adjust-stock - Adjusting stock", id);
        Integer adjustment = request.get("adjustment");
        return ResponseEntity.ok(partService.adjustStock(id, adjustment));
    }

    /**
     * Ngừng sử dụng phụ tùng (đánh dấu là không còn sử dụng)
     */
    @PatchMapping("/{id}/discontinue")
    public ResponseEntity<Part> discontinuePart(@PathVariable Long id) {
        log.info("PATCH /api/staff/parts/{}/discontinue - Discontinuing part", id);
        return ResponseEntity.ok(partService.discontinuePart(id));
    }

    /**
     * Xóa phụ tùng khỏi hệ thống
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePart(@PathVariable Long id) {
        log.info("DELETE /api/staff/parts/{} - Deleting part", id);
        partService.deletePart(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Xử lý các exception RuntimeException trong controller
     */
    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, String>> handleException(RuntimeException e) {
        log.error("Error in PartController: {}", e.getMessage());
        return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
    }
}
