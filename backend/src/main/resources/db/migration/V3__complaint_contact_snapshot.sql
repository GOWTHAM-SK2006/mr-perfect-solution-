ALTER TABLE complaints
    ADD COLUMN IF NOT EXISTS contact_name VARCHAR(150) NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS contact_mobile VARCHAR(20) NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS contact_email VARCHAR(160) NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_complaints_contact_mobile ON complaints(contact_mobile);
