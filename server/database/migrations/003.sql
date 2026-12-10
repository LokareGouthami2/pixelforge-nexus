ALTER TABLE bugs ADD COLUMN resolved_at timestamptz;
UPDATE bugs SET resolved_at=updated_at WHERE status IN ('Fixed','Retesting','Closed');
