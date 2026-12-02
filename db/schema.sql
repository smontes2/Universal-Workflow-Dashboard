CREATE DATABASE IF NOT EXISTS workflow_dashboard;
USE workflow_dashboard;

CREATE TABLE IF NOT EXISTS workflow_items (
  id VARCHAR(24) PRIMARY KEY,
  patient_ref VARCHAR(80) NOT NULL,
  request_type ENUM('Referral', 'Diagnostic') NOT NULL,
  destination VARCHAR(120) NOT NULL,
  status ENUM('New', 'Scheduled', 'Awaiting report', 'Ready for review', 'Closed') NOT NULL DEFAULT 'New',
  owner VARCHAR(100) NULL,
  due_date DATE NULL,
  last_update DATE NOT NULL,
  priority ENUM('Routine', 'Urgent') NOT NULL DEFAULT 'Routine',
  report_received TINYINT(1) NOT NULL DEFAULT 0,
  reviewed TINYINT(1) NOT NULL DEFAULT 0,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status_due (status, due_date),
  INDEX idx_owner (owner)
);

INSERT IGNORE INTO workflow_items
  (id, patient_ref, request_type, destination, status, owner, due_date, last_update, priority, report_received, reviewed, notes)
VALUES
  ('RF-2048', 'Case 2048', 'Referral', 'Northside Dermatology', 'Awaiting report', 'Maya Patel', '2026-11-28', '2026-11-26', 'Urgent', 0, 0, 'Called facility; report still outstanding.'),
  ('DG-2047', 'Case 2047', 'Diagnostic', 'Lakeside Pathology', 'Ready for review', 'Jordan Lee', '2026-11-29', '2026-11-27', 'Routine', 1, 0, 'Pathology report received.'),
  ('RF-2046', 'Case 2046', 'Referral', 'Binghamton Skin Center', 'Scheduled', 'Maya Patel', '2026-12-02', '2026-11-27', 'Routine', 0, 0, 'Consult scheduled for next week.'),
  ('DG-2045', 'Case 2045', 'Diagnostic', 'UHS Imaging', 'Awaiting report', 'Unassigned', '2026-11-26', '2026-11-21', 'Urgent', 0, 0, 'Follow up with external facility.'),
  ('RF-2044', 'Case 2044', 'Referral', 'Southern Tier Dermatology', 'Closed', 'Jordan Lee', '2026-11-25', '2026-11-27', 'Routine', 1, 1, 'Report reviewed; handoff complete.'),
  ('DG-2043', 'Case 2043', 'Diagnostic', 'Lourdes Lab', 'New', 'Unassigned', '2026-12-03', '2026-11-27', 'Routine', 0, 0, 'New diagnostic order entered.');
