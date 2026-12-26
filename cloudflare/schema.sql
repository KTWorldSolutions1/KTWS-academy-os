CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY,owner TEXT NOT NULL,kind TEXT NOT NULL,payload TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1,updated TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_records_owner_kind ON records(owner,kind);
CREATE TABLE IF NOT EXISTS audit(id TEXT PRIMARY KEY,owner TEXT NOT NULL,record_id TEXT NOT NULL,action TEXT NOT NULL,at TEXT NOT NULL,payload TEXT NOT NULL,revision INTEGER,actor TEXT,snapshot TEXT);
CREATE UNIQUE INDEX IF NOT EXISTS idx_audit_record_revision ON audit(owner,record_id,revision);
CREATE TABLE IF NOT EXISTS school_files(key TEXT PRIMARY KEY,owner TEXT NOT NULL,campus TEXT NOT NULL,student TEXT,category TEXT NOT NULL,name TEXT NOT NULL,mime TEXT NOT NULL,actor TEXT NOT NULL,created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,password TEXT,active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,account TEXT NOT NULL,expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS activations(token TEXT PRIMARY KEY,account TEXT NOT NULL,expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS attempts(key TEXT PRIMARY KEY,count INTEGER NOT NULL,expires INTEGER NOT NULL);

CREATE TABLE IF NOT EXISTS partner_accounts(account TEXT PRIMARY KEY,partner TEXT NOT NULL,campus TEXT NOT NULL,active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS partner_grants(id TEXT PRIMARY KEY,account TEXT NOT NULL,partner TEXT NOT NULL,student TEXT NOT NULL,campus TEXT NOT NULL,fields TEXT NOT NULL,consent_key TEXT NOT NULL,expires INTEGER NOT NULL,approved_by TEXT NOT NULL,approved_at TEXT NOT NULL,revoked_at TEXT);
CREATE INDEX IF NOT EXISTS idx_partner_grants_account ON partner_grants(account,expires);
CREATE TABLE IF NOT EXISTS student_accounts(account TEXT PRIMARY KEY,student TEXT NOT NULL UNIQUE,campus TEXT NOT NULL,consent_key TEXT NOT NULL,active INTEGER NOT NULL DEFAULT 1,invited_at TEXT NOT NULL,activated_at TEXT);
CREATE INDEX IF NOT EXISTS idx_student_accounts_student ON student_accounts(student,campus);


CREATE TABLE IF NOT EXISTS billing_charges(
 id TEXT PRIMARY KEY, owner TEXT NOT NULL,campus TEXT NOT NULL,student TEXT NOT NULL,
 amount_cents INTEGER NOT NULL CHECK(amount_cents>0),description TEXT NOT NULL,
 category TEXT NOT NULL,due_date TEXT NOT NULL,funding_type TEXT,
 status TEXT NOT NULL CHECK(status IN ('Open','Voided')),created TEXT NOT NULL,created_by TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_billing_charges_student ON billing_charges(owner,campus,student);
CREATE TABLE IF NOT EXISTS billing_payments(
 id TEXT PRIMARY KEY,owner TEXT NOT NULL,campus TEXT NOT NULL,student TEXT NOT NULL,
 charge_id TEXT NOT NULL,provider TEXT NOT NULL,source TEXT NOT NULL,
 amount_cents INTEGER NOT NULL CHECK(amount_cents>0),
 refunded_cents INTEGER NOT NULL DEFAULT 0,disputed_cents INTEGER NOT NULL DEFAULT 0,
 status TEXT NOT NULL CHECK(status IN ('Pending','Confirmed','Rejected')),
 external_ref TEXT,notes TEXT NOT NULL DEFAULT '',created TEXT NOT NULL,
 received_at TEXT,created_by TEXT NOT NULL,verified_by TEXT,verified_at TEXT,
 FOREIGN KEY(charge_id) REFERENCES billing_charges(id));
CREATE INDEX IF NOT EXISTS idx_billing_payments_student ON billing_payments(owner,campus,student);
CREATE UNIQUE INDEX IF NOT EXISTS idx_billing_payment_external ON billing_payments(owner,source,external_ref) WHERE external_ref IS NOT NULL AND source='Stripe';
CREATE TABLE IF NOT EXISTS billing_stripe_sessions(
 id TEXT PRIMARY KEY,owner TEXT NOT NULL,campus TEXT NOT NULL,student TEXT NOT NULL,
 charge_id TEXT NOT NULL,amount_cents INTEGER NOT NULL CHECK(amount_cents>0),
 status TEXT NOT NULL,created TEXT NOT NULL,expires_at INTEGER NOT NULL,
 payment_intent TEXT,FOREIGN KEY(charge_id) REFERENCES billing_charges(id));
CREATE INDEX IF NOT EXISTS idx_billing_sessions_charge ON billing_stripe_sessions(owner,charge_id,status);
CREATE TABLE IF NOT EXISTS billing_webhook_events(
 id TEXT PRIMARY KEY,type TEXT NOT NULL,handled TEXT NOT NULL,payment_ref TEXT,
 outcome TEXT NOT NULL);

-- Employee payroll punches are append-only. Personnel changes must use a separate reviewed correction workflow.
CREATE TABLE IF NOT EXISTS employee_punches(id TEXT PRIMARY KEY,employee_id TEXT NOT NULL,campus_id TEXT NOT NULL,action TEXT NOT NULL CHECK(action IN ('clock_in','break_start','break_end','clock_out')),at TEXT NOT NULL,actor TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_employee_punches_employee_time ON employee_punches(employee_id,at);
CREATE TABLE IF NOT EXISTS employee_payroll_approvals(employee_id TEXT NOT NULL,week TEXT NOT NULL,approved_by TEXT NOT NULL,approved_at TEXT NOT NULL,PRIMARY KEY(employee_id,week));

-- Confidential employee pay rates, separate from ordinary staff records.
CREATE TABLE IF NOT EXISTS employee_pay_rates(employee_id TEXT NOT NULL,campus_id TEXT NOT NULL,rate_cents INTEGER NOT NULL CHECK(rate_cents>0),updated_by TEXT NOT NULL,updated_at TEXT NOT NULL,PRIMARY KEY(employee_id,campus_id));
CREATE TABLE IF NOT EXISTS employee_pay_rate_audit(id TEXT PRIMARY KEY,employee_id TEXT NOT NULL,campus_id TEXT NOT NULL,previous_cents INTEGER,new_cents INTEGER NOT NULL,actor TEXT NOT NULL,at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_pay_rate_audit ON employee_pay_rate_audit(employee_id,campus_id,at);

-- School-owner profiles are provisioned without passwords or activated logins.
-- An authenticated existing owner must issue each personal one-use activation link.
INSERT OR IGNORE INTO records(id,owner,kind,payload,revision,updated) VALUES
('school-owner-manny','academy-owner','staff','{"id":"school-owner-manny","kind":"staff","name":"Manny","status":"Active","email":"manny.e@lonestar-tda.com","accessRole":"School owner","campusIds":[],"position":"School Owner","department":"School Leadership"}',1,strftime('%Y-%m-%dT%H:%M:%fZ','now')),
('school-owner-alisha','academy-owner','staff','{"id":"school-owner-alisha","kind":"staff","name":"Alisha","status":"Active","email":"alisha.a@lonestar-tda.com","accessRole":"School owner","campusIds":[],"position":"School Owner","department":"School Leadership"}',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'));

-- Audited correction proposals never mutate the original punch event.
CREATE TABLE IF NOT EXISTS employee_punch_corrections(
 id TEXT PRIMARY KEY, employee_id TEXT NOT NULL,punch_id TEXT NOT NULL,week TEXT NOT NULL,
 original_at TEXT NOT NULL,proposed_at TEXT NOT NULL,proposed_action TEXT,proposed_campus_id TEXT,reason TEXT NOT NULL,
 requested_by TEXT NOT NULL,requested_at TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('Pending','Approved','Rejected')),
 reviewed_by TEXT,reviewed_at TEXT);
CREATE INDEX IF NOT EXISTS idx_punch_correction_employee ON employee_punch_corrections(employee_id,week,status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_punch_correction_pending ON employee_punch_corrections(punch_id) WHERE status='Pending' AND punch_id!='';
-- Rules are explicitly opted into by a campus manager; no automated external communications.
CREATE TABLE IF NOT EXISTS academy_workflow_rules(
 id TEXT PRIMARY KEY,campus_id TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('permit','tpr','admissions','fleet')),
 enabled INTEGER NOT NULL DEFAULT 0,created_by TEXT NOT NULL,updated_at TEXT NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS idx_workflow_rule_kind ON academy_workflow_rules(campus_id,kind);
CREATE TABLE IF NOT EXISTS academy_workflow_runs(
 id TEXT PRIMARY KEY,scheduled_for TEXT NOT NULL,completed_at TEXT NOT NULL,
 rule_id TEXT NOT NULL,created_count INTEGER NOT NULL DEFAULT 0,
 UNIQUE(scheduled_for,rule_id));

-- FMCSA Web Service transport audit: minimal identifiers, never personal license numbers.
CREATE TABLE IF NOT EXISTS tpr_webservice_submissions(
 id TEXT PRIMARY KEY, student_id TEXT NOT NULL,campus_id TEXT NOT NULL,
 training_type TEXT NOT NULL,completion_date TEXT NOT NULL,
 initiated_by TEXT NOT NULL,initiated_at TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('Pending','Accepted','Rejected','Needs reconciliation')),
 http_status INTEGER,receipt_note TEXT,
 UNIQUE(student_id,campus_id,training_type,completion_date));
CREATE INDEX IF NOT EXISTS idx_tpr_webservice_status ON tpr_webservice_submissions(campus_id,status);

-- Manual ledger correction is an append-only accounting reversal, never a refund.
-- The original receipt and original charge remain available to auditors.
CREATE TABLE IF NOT EXISTS billing_payment_reversals(
 id TEXT PRIMARY KEY,
 owner TEXT NOT NULL,
 campus TEXT NOT NULL,
 student TEXT NOT NULL,
 payment_id TEXT NOT NULL UNIQUE,
 charge_id TEXT NOT NULL,
 reason TEXT NOT NULL,
 reversed_by TEXT NOT NULL,
 reversed_at TEXT NOT NULL,
 FOREIGN KEY(payment_id) REFERENCES billing_payments(id)
);
CREATE INDEX IF NOT EXISTS idx_billing_payment_reversals_student
 ON billing_payment_reversals(owner,campus,student);
CREATE TABLE IF NOT EXISTS billing_charge_voids(
 id TEXT PRIMARY KEY,
 owner TEXT NOT NULL,
 campus TEXT NOT NULL,
 student TEXT NOT NULL,
 charge_id TEXT NOT NULL UNIQUE,
 reason TEXT NOT NULL,
 voided_by TEXT NOT NULL,
 voided_at TEXT NOT NULL,
 FOREIGN KEY(charge_id) REFERENCES billing_charges(id)
);

-- Executive demo feedback is a leadership decision log, not student data.
CREATE TABLE IF NOT EXISTS academy_demo_feedback (
 id TEXT PRIMARY KEY,
 chapter TEXT NOT NULL,
 type TEXT NOT NULL,
 priority TEXT NOT NULL,
 comment TEXT NOT NULL,
 reviewer TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'New',
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 updated_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_academy_demo_feedback_priority ON academy_demo_feedback(priority,status,created_at);


-- First-party private staff messaging. No external chat account or provider.
CREATE TABLE IF NOT EXISTS academy_team_channels(
 id TEXT PRIMARY KEY,kind TEXT NOT NULL CHECK(kind IN ('school','campus','group','direct')),
 name TEXT NOT NULL,campus_id TEXT,participants TEXT NOT NULL DEFAULT '[]',
 created_by TEXT NOT NULL,created_at TEXT NOT NULL,last_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_academy_team_channels_activity ON academy_team_channels(last_at);
CREATE TABLE IF NOT EXISTS academy_team_messages(
 seq INTEGER PRIMARY KEY AUTOINCREMENT,id TEXT NOT NULL UNIQUE,
 channel_id TEXT NOT NULL,author_id TEXT NOT NULL,body TEXT NOT NULL,
 reply_to TEXT,priority TEXT NOT NULL DEFAULT 'normal' CHECK(priority IN ('normal','important')),
 created_at TEXT NOT NULL,
 FOREIGN KEY(channel_id) REFERENCES academy_team_channels(id));
CREATE INDEX IF NOT EXISTS idx_academy_team_messages_channel_seq ON academy_team_messages(channel_id,seq);
CREATE TABLE IF NOT EXISTS academy_team_reads(
 channel_id TEXT NOT NULL,account_id TEXT NOT NULL,last_seq INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(channel_id,account_id),FOREIGN KEY(channel_id) REFERENCES academy_team_channels(id));


-- Employee onboarding case management is metadata only. Restricted employee forms must
-- NOT be stored here or in general school records; keep confidential uploads gated.
CREATE TABLE IF NOT EXISTS employee_onboarding_cases(
 id TEXT PRIMARY KEY, campus_id TEXT NOT NULL, employee_name TEXT NOT NULL,
 email TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', job_title TEXT NOT NULL,
 start_date TEXT NOT NULL, accepted_offer_at TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'Draft' CHECK(status IN
 ('Draft','Invited','In progress','Employee submitted','Corrections requested','HR review','HR verified','Complete','Cancelled')),
 created_by TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
 reviewed_by TEXT, reviewed_at TEXT, approved_by TEXT, approved_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_employee_onboarding_campus ON employee_onboarding_cases(campus_id,status);
CREATE TABLE IF NOT EXISTS employee_onboarding_audit(
 id TEXT PRIMARY KEY, case_id TEXT NOT NULL, action TEXT NOT NULL, actor TEXT NOT NULL,
 at TEXT NOT NULL, details TEXT NOT NULL DEFAULT '{}',
 FOREIGN KEY(case_id) REFERENCES employee_onboarding_cases(id)
);
CREATE INDEX IF NOT EXISTS idx_employee_onboarding_audit_case ON employee_onboarding_audit(case_id,at);


-- Invitation hashes and employee-only session hashes; neither contains a raw URL token.
CREATE TABLE IF NOT EXISTS employee_onboarding_invites(
 id TEXT PRIMARY KEY,case_id TEXT NOT NULL,token_hash TEXT NOT NULL UNIQUE,
 expires_at INTEGER NOT NULL,used_at TEXT,revoked_at TEXT,created_at TEXT NOT NULL,
 created_by TEXT NOT NULL,email_status TEXT NOT NULL DEFAULT 'Not sent',
 sms_status TEXT NOT NULL DEFAULT 'Not sent',
 FOREIGN KEY(case_id) REFERENCES employee_onboarding_cases(id)
);
CREATE INDEX IF NOT EXISTS idx_employee_invites_case ON employee_onboarding_invites(case_id,expires_at);
CREATE TABLE IF NOT EXISTS employee_onboarding_sessions(
 token_hash TEXT PRIMARY KEY,case_id TEXT NOT NULL,expires_at INTEGER NOT NULL,
 FOREIGN KEY(case_id) REFERENCES employee_onboarding_cases(id)
);
CREATE INDEX IF NOT EXISTS idx_employee_sessions_case ON employee_onboarding_sessions(case_id);
-- Encrypted private employee documents will be stored only in R2 when security acceptance is granted.
CREATE TABLE IF NOT EXISTS employee_onboarding_documents(
 id TEXT PRIMARY KEY,case_id TEXT NOT NULL,group_name TEXT NOT NULL CHECK(group_name IN ('personnel','payroll','eligibility')),
 form_name TEXT NOT NULL,r2_key TEXT NOT NULL UNIQUE,
 mime TEXT NOT NULL,size_bytes INTEGER NOT NULL,version INTEGER NOT NULL DEFAULT 1,
 submitted_at TEXT NOT NULL,verified_at TEXT,verified_by TEXT,verification_note TEXT,
 FOREIGN KEY(case_id) REFERENCES employee_onboarding_cases(id),
 UNIQUE(case_id,form_name,version)
);
CREATE INDEX IF NOT EXISTS idx_employee_documents_case ON employee_onboarding_documents(case_id,group_name);


-- Separate HR entitlements. No staff role automatically grants payroll/I-9 access.
CREATE TABLE IF NOT EXISTS employee_onboarding_hr_grants(
 email TEXT NOT NULL,campus_id TEXT NOT NULL,group_name TEXT NOT NULL CHECK(group_name IN ('payroll','eligibility')),
 approved_by TEXT NOT NULL,approved_at TEXT NOT NULL,revoked_at TEXT,
 PRIMARY KEY(email,campus_id,group_name)
);
CREATE INDEX IF NOT EXISTS idx_employee_hr_grants ON employee_onboarding_hr_grants(campus_id,email,revoked_at);

-- Academy OS 3: recognition is independent of student training/completion records.
-- The audit is atomic with the recognition INSERT. No student payload is changed.
CREATE TRIGGER IF NOT EXISTS academy_ceremony_recognition_audit
AFTER INSERT ON records WHEN NEW.kind='ceremony-recognition'
BEGIN
 INSERT INTO audit(id,owner,record_id,action,at,payload,revision,actor,snapshot)
 VALUES(NEW.id||'-audit',NEW.owner,NEW.id,'Ceremony recognition',NEW.updated,
 '{"kind":"ceremony-recognition","note":"Cohort recognition only; no training or certification changes"}',
 NEW.revision,'Owner-authorized Academy OS 3 migration',NEW.payload);
END;

-- Academy OS 3: account-scoped notification history and preferences; no private previews.
CREATE TABLE IF NOT EXISTS academy_notification_preferences(account_id TEXT PRIMARY KEY,payload TEXT NOT NULL,updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS academy_notifications(id TEXT PRIMARY KEY,account_id TEXT NOT NULL,event_key TEXT NOT NULL,category TEXT NOT NULL,campus_id TEXT NOT NULL,record_id TEXT NOT NULL,record_kind TEXT NOT NULL,title TEXT NOT NULL,page TEXT NOT NULL,created_at TEXT NOT NULL,read_at TEXT,delivery_status TEXT NOT NULL,UNIQUE(account_id,event_key));
CREATE INDEX IF NOT EXISTS idx_academy_notifications_account ON academy_notifications(account_id,created_at);
CREATE TABLE IF NOT EXISTS academy_notification_sync(account_id TEXT PRIMARY KEY,synced_at TEXT NOT NULL);

-- Public source retrieval metadata. No raw source text or student data stored here.
CREATE TABLE IF NOT EXISTS academy_source_checks(id TEXT PRIMARY KEY,source_id TEXT NOT NULL,hour_bucket TEXT NOT NULL,status TEXT NOT NULL,attempts INTEGER NOT NULL,checked_at TEXT NOT NULL,content_hash TEXT,change_state TEXT,http_status INTEGER,content_type TEXT,last_modified TEXT,error TEXT,UNIQUE(source_id,hour_bucket));
CREATE INDEX IF NOT EXISTS idx_source_checks_recent ON academy_source_checks(source_id,checked_at);
CREATE TABLE IF NOT EXISTS academy_intelligence_settings(campus_id TEXT PRIMARY KEY,enabled INTEGER NOT NULL,time_zone TEXT NOT NULL,updated_at TEXT NOT NULL,updated_by TEXT NOT NULL);

CREATE TRIGGER IF NOT EXISTS academy_theory_history_audit
AFTER INSERT ON records WHEN NEW.kind='theory-history'
BEGIN
 INSERT INTO audit(id,owner,record_id,action,at,payload,revision,actor,snapshot)
 VALUES(NEW.id||'-audit',NEW.owner,NEW.id,'Historical theory results',NEW.updated,'{"kind":"theory-history","note":"Manager-attested course average; no final-exam or certification changes"}',NEW.revision,'Owner-authorized historical theory entry',NEW.payload);
END;

CREATE TABLE IF NOT EXISTS academy_intelligence_actions(id TEXT PRIMARY KEY,campus_id TEXT NOT NULL,briefing_id TEXT NOT NULL,priority_index INTEGER NOT NULL,status TEXT NOT NULL,task_id TEXT,reason TEXT NOT NULL,updated_at TEXT NOT NULL,actor TEXT NOT NULL,UNIQUE(briefing_id,priority_index));

-- Project Academy One: separate, provenance-labelled student workflow evidence.
CREATE TABLE IF NOT EXISTS academy_one_events (
 id TEXT PRIMARY KEY, campus TEXT NOT NULL, student TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('log','goal','application','message','ack')),
 status TEXT NOT NULL, payload TEXT NOT NULL, actor TEXT NOT NULL,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS academy_one_student_events ON academy_one_events(campus,student,kind,created_at);
CREATE INDEX IF NOT EXISTS academy_one_campus_queue ON academy_one_events(campus,kind,status,created_at);
CREATE UNIQUE INDEX IF NOT EXISTS academy_one_active_student_log ON academy_one_events(campus,student) WHERE kind='log' AND status='Running';

-- Campus-approved employer opportunities; consented referrals are isolated.
CREATE TABLE IF NOT EXISTS academy_one_jobs (
 id TEXT PRIMARY KEY, campus TEXT NOT NULL, partner TEXT NOT NULL, status TEXT NOT NULL,
 payload TEXT NOT NULL, actor TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS academy_one_jobs_scope ON academy_one_jobs(campus,status,partner);
CREATE TABLE IF NOT EXISTS academy_one_referrals (
 id TEXT PRIMARY KEY, job TEXT NOT NULL, campus TEXT NOT NULL, partner TEXT NOT NULL, student TEXT NOT NULL,
 status TEXT NOT NULL, consent_at TEXT NOT NULL, reviewed_at TEXT, reviewed_by TEXT,
 UNIQUE(job,student)
);
CREATE INDEX IF NOT EXISTS academy_one_referrals_scope ON academy_one_referrals(campus,partner,status);
