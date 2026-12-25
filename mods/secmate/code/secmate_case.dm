/datum/secmate_participant
	var/uid = 0
	var/crew_record_uid = 0
	var/name = "Unknown"
	var/job = "N/A"
	var/role = CASE_ROLE_SUSPECT
	var/notes = ""

/datum/secmate_participant/New(new_uid = 0, new_crew_uid = 0, new_name = "Unknown", new_job = "N/A", new_role = CASE_ROLE_SUSPECT, new_notes = "")
	..()
	uid = new_uid
	crew_record_uid = new_crew_uid
	name = new_name
	job = new_job
	role = new_role
	notes = new_notes

/datum/secmate_material
	var/uid = 0
	var/material_type = CASE_MATERIAL_NOTE
	var/title = ""
	var/content = ""
	var/author_name = "Unknown"
	var/created_at = ""

/datum/secmate_material/New(new_uid = 0, new_type = CASE_MATERIAL_NOTE, new_title = "", new_content = "", new_author = "Unknown", new_created_at = "")
	..()
	uid = new_uid
	material_type = new_type
	title = new_title
	content = new_content
	author_name = new_author
	created_at = new_created_at

/datum/computer_file/data/security_case
	filetype = "CASE"
	var/case_code = ""
	var/title = "Untitled Case"
	var/created_at = ""
	var/author_name = "Unknown"
	var/lead_officer = "Unassigned"
	var/status = CASE_STATUS_OPEN
	var/summary = ""
	var/alleged_violations = ""
	var/notes = ""
	var/version = 1
	var/next_child_uid = 1
	var/list/participants = list()
	var/list/materials = list()
	var/list/linked_warrant_uids = list()
	var/list/linked_punishment_uids = list()
	var/list/activity_log = list()

/datum/computer_file/data/security_case/New()
	..()
	if(!GLOB.secmate_next_case_seq)
		GLOB.secmate_next_case_seq = 1
	case_code = "CASE-[num2text(GLOB.secmate_next_case_seq++, 3)]"
	created_at = "[stationdate2text()] [stationtime2text()]"
	GLOB.all_security_cases += src

/datum/computer_file/data/security_case/Destroy()
	GLOB.all_security_cases -= src
	QDEL_NULL_LIST(participants)
	QDEL_NULL_LIST(materials)
	linked_warrant_uids = null
	linked_punishment_uids = null
	activity_log = null
	. = ..()

/datum/computer_file/data/security_case/proc/add_log_entry(author, action, details = "")
	var/list/entry = list(
		"timestamp" = "[stationdate2text()] [stationtime2text()]",
		"author" = author || "System",
		"action" = action,
		"details" = details,
	)
	activity_log.Insert(1, list(entry))
	if(length(activity_log) > SECMATE_MAX_LOG_ENTRIES)
		activity_log.Cut(SECMATE_MAX_LOG_ENTRIES + 1)

/datum/computer_file/data/security_case/proc/allocate_child_uid()
	return next_child_uid++
