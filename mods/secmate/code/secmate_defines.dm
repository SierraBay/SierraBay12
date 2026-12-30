#define CASE_STATUS_OPEN "Open"
#define CASE_STATUS_INVESTIGATION "Under investigation"
#define CASE_STATUS_REVIEW "Pending review"
#define CASE_STATUS_CLOSED "Closed"
#define CASE_STATUS_ARCHIVED "Archived"

#define CASE_ROLE_SUSPECT "Suspect"
#define CASE_ROLE_VICTIM "Victim"
#define CASE_ROLE_WITNESS "Witness"
#define CASE_ROLE_OTHER "Other involved person"

#define CASE_MATERIAL_STATEMENT "Statement"
#define CASE_MATERIAL_REPORT "Report"
#define CASE_MATERIAL_FORENSICS "Forensic Analysis"
#define CASE_MATERIAL_EVIDENCE "Physical Evidence"
#define CASE_MATERIAL_NOTE "Service Note"

#define FINE_STATUS_NA "N/A"
#define FINE_STATUS_UNPAID "Unpaid"
#define FINE_STATUS_PAID "Paid"
#define FINE_STATUS_FAILED "Failed"

#define SECMATE_MAX_TITLE_LEN 120
#define SECMATE_MAX_NAME_LEN 128
#define SECMATE_MAX_TEXT_LEN 2048
#define SECMATE_MAX_LOG_ENTRIES 200
#define SECMATE_MAX_FINE 1000000
#define SECMATE_MAX_BRIG_MINUTES 240

GLOBAL_LIST_AS(secmate_case_statuses, list(CASE_STATUS_OPEN, CASE_STATUS_INVESTIGATION, CASE_STATUS_REVIEW, CASE_STATUS_CLOSED, CASE_STATUS_ARCHIVED))
GLOBAL_LIST_AS(secmate_case_roles, list(CASE_ROLE_SUSPECT, CASE_ROLE_VICTIM, CASE_ROLE_WITNESS, CASE_ROLE_OTHER))
GLOBAL_LIST_AS(secmate_material_types, list(CASE_MATERIAL_STATEMENT, CASE_MATERIAL_REPORT, CASE_MATERIAL_FORENSICS, CASE_MATERIAL_EVIDENCE, CASE_MATERIAL_NOTE))

GLOBAL_LIST_EMPTY(all_security_cases)
GLOBAL_VAR_INIT(secmate_next_case_seq)
GLOBAL_LIST_EMPTY(secmate_activity_log)
GLOBAL_LIST_EMPTY(secmate_force_auth_log)

/datum/computer_file/data/warrant
	var/linked_case_uid = 0
	var/version = 1

/datum/computer_file/data/punishment
	var/linked_case_uid = 0
	var/version = 1
	var/fine_paid = FALSE
	var/fine_payment_status = FINE_STATUS_NA
	var/fine_processing = FALSE
