-- Add maintenance interval columns to vehicles table
-- These columns store the maintenance schedule for each vehicle

-- Add maintenance_interval_km (default: 10000 for standard, 15000 for EV)
SET @sql = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
     WHERE table_schema = DATABASE() 
     AND table_name = 'vehicles' 
     AND column_name = 'maintenance_interval_km') = 0,
    'ALTER TABLE vehicles ADD COLUMN maintenance_interval_km INT DEFAULT 10000 AFTER last_service_km',
    'SELECT ''Column maintenance_interval_km already exists'' AS message'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add maintenance_interval_months (default: 6 months)
SET @sql = IF(
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS 
     WHERE table_schema = DATABASE() 
     AND table_name = 'vehicles' 
     AND column_name = 'maintenance_interval_months') = 0,
    'ALTER TABLE vehicles ADD COLUMN maintenance_interval_months INT DEFAULT 6 AFTER maintenance_interval_km',
    'SELECT ''Column maintenance_interval_months already exists'' AS message'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Update existing vehicles: Set EV intervals for electric vehicles
-- Detect EV by brand/model keywords
UPDATE vehicles 
SET maintenance_interval_km = 15000, maintenance_interval_months = 6
WHERE LOWER(brand) LIKE '%tesla%' 
   OR LOWER(brand) LIKE '%electric%'
   OR LOWER(model) LIKE '%ev%'
   OR LOWER(model) LIKE '%electric%'
   OR LOWER(model) LIKE '%ioniq%'
   OR LOWER(model) LIKE '%leaf%'
   OR LOWER(model) LIKE '%e-tron%'
   OR LOWER(model) LIKE '%eq%'
   OR LOWER(model) LIKE '%i3%'
   OR LOWER(model) LIKE '%i4%'
   OR LOWER(model) LIKE '%i8%'
   OR LOWER(model) LIKE '%zoe%'
   OR LOWER(model) LIKE '%bolt%'
   OR LOWER(model) LIKE '%volt%'
   OR battery_capacity_kwh IS NOT NULL;

-- Set default intervals for other vehicles (if not set)
UPDATE vehicles 
SET maintenance_interval_km = COALESCE(maintenance_interval_km, 10000),
    maintenance_interval_months = COALESCE(maintenance_interval_months, 6)
WHERE maintenance_interval_km IS NULL OR maintenance_interval_months IS NULL;

