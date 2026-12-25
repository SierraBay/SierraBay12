/proc/secmate_sanitize_text(input, max_len = SECMATE_MAX_TEXT_LEN)
	if(!istext(input))
		return ""
	return sanitize(input, max_length = max_len, encode = 0, trim = 1, extra = 1)

/proc/secmate_escape_pencode(input)
	if(!istext(input))
		input = "[input]"
	return replace_characters(input, list("\[" = "(", "]" = ")", "<" = "&lt;", ">" = "&gt;"))

/proc/secmate_escape_html(input)
	if(!istext(input))
		input = "[input]"
	return html_encode(input)

/proc/secmate_record_activity(mob/user, action, details = "", datum/computer_file/data/security_case/linked_case = null)
	var/list/identity = secmate_get_operator_identity(user)
	var/author = identity["signature"]
	var/list/entry = list(
		"timestamp" = "[stationdate2text()] [stationtime2text()]",
		"author" = author,
		"action" = action,
		"details" = details,
		"case_code" = linked_case ? linked_case.case_code : null,
	)
	GLOB.secmate_activity_log.Insert(1, list(entry))
	if(length(GLOB.secmate_activity_log) > SECMATE_MAX_LOG_ENTRIES)
		GLOB.secmate_activity_log.Cut(SECMATE_MAX_LOG_ENTRIES + 1)
	if(istype(linked_case))
		linked_case.add_log_entry(author, action, details)

/proc/secmate_find_case_by_uid(uid)
	RETURN_TYPE(/datum/computer_file/data/security_case)
	if(!isnum(uid) || uid <= 0)
		return null
	for(var/datum/computer_file/data/security_case/C as anything in GLOB.all_security_cases)
		if(C.uid == uid)
			return C
	return null

/proc/secmate_find_crew_record_by_uid(uid)
	RETURN_TYPE(/datum/computer_file/report/crew_record)
	if(!isnum(uid) || uid <= 0)
		return null
	for(var/datum/computer_file/report/crew_record/CR as anything in GLOB.all_crew_records)
		if(CR.uid == uid)
			return CR
	return null

/proc/secmate_create_case(mob/user, title, summary = "", alleged_violations = "", lead_officer = "", notes = "", obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return null
	var/clean_title = secmate_sanitize_text(title, SECMATE_MAX_TITLE_LEN)
	if(!length(clean_title))
		return null
	var/list/identity = secmate_get_operator_identity(user)
	var/datum/computer_file/data/security_case/C = new()
	C.title = clean_title
	C.author_name = identity["signature"]
	var/clean_lead = secmate_sanitize_text(lead_officer, SECMATE_MAX_NAME_LEN)
	C.lead_officer = length(clean_lead) ? clean_lead : identity["name"]
	C.summary = secmate_sanitize_text(summary, SECMATE_MAX_TEXT_LEN)
	C.alleged_violations = secmate_sanitize_text(alleged_violations, SECMATE_MAX_TEXT_LEN)
	C.notes = secmate_sanitize_text(notes, SECMATE_MAX_TEXT_LEN)
	secmate_record_activity(user, "Case Created", "[C.case_code]: [C.title]", C)
	return C

/proc/secmate_update_case(mob/user, datum/computer_file/data/security_case/C, list/payload, expected_version, obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: security access required.")
	if(!istype(C) || QDELETED(C))
		return list("ok" = FALSE, "message" = "Case not found.")
	if(isnum(expected_version) && C.version != expected_version)
		return list("ok" = FALSE, "message" = "Conflict: case was updated by another operator. Reload and try again.")

	var/clean_title = secmate_sanitize_text(payload["title"], SECMATE_MAX_TITLE_LEN)
	if(!length(clean_title))
		return list("ok" = FALSE, "message" = "Case title cannot be empty.")

	C.title = clean_title
	C.lead_officer = secmate_sanitize_text(payload["lead_officer"], SECMATE_MAX_NAME_LEN) || "Unassigned"
	C.summary = secmate_sanitize_text(payload["summary"], SECMATE_MAX_TEXT_LEN)
	C.alleged_violations = secmate_sanitize_text(payload["alleged_violations"], SECMATE_MAX_TEXT_LEN)
	C.notes = secmate_sanitize_text(payload["notes"], SECMATE_MAX_TEXT_LEN)
	C.version++
	secmate_record_activity(user, "Case Updated", "[C.case_code]: details updated", C)
	return list("ok" = TRUE, "message" = "Case [C.case_code] updated.")

/proc/secmate_set_case_status(mob/user, datum/computer_file/data/security_case/C, new_status, expected_version = null, obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: security access required.")
	if(!istype(C) || QDELETED(C))
		return list("ok" = FALSE, "message" = "Case not found.")
	if(!(new_status in GLOB.secmate_case_statuses))
		return list("ok" = FALSE, "message" = "Invalid case status.")
	if(isnum(expected_version) && C.version != expected_version)
		return list("ok" = FALSE, "message" = "Conflict: case was updated by another operator.")
	if(C.status == new_status)
		return list("ok" = TRUE, "message" = "Case status unchanged.")

	var/old_status = C.status
	C.status = new_status
	C.version++
	secmate_record_activity(user, "Case Status Changed", "[C.case_code]: [old_status] -> [new_status]", C)
	return list("ok" = TRUE, "message" = "Case [C.case_code] marked [new_status].")

/proc/secmate_add_case_participant(mob/user, datum/computer_file/data/security_case/C, crew_record_uid, custom_name, custom_job, role, notes = "", obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: security access required.")
	if(!istype(C) || QDELETED(C))
		return list("ok" = FALSE, "message" = "Case not found.")
	if(!(role in GLOB.secmate_case_roles))
		return list("ok" = FALSE, "message" = "Invalid participant role.")

	var/resolved_uid = 0
	var/resolved_name = ""
	var/resolved_job = "N/A"
	var/datum/computer_file/report/crew_record/CR = secmate_find_crew_record_by_uid(crew_record_uid)
	if(CR)
		resolved_uid = CR.uid
		resolved_name = html_decode(CR.get_name())
		resolved_job = html_decode(CR.get_job()) || "N/A"
	else
		resolved_name = secmate_sanitize_text(custom_name, SECMATE_MAX_NAME_LEN)
		resolved_job = secmate_sanitize_text(custom_job, SECMATE_MAX_NAME_LEN) || "Unknown"
		if(!length(resolved_name))
			return list("ok" = FALSE, "message" = "Participant name is required.")

	var/clean_notes = secmate_sanitize_text(notes, SECMATE_MAX_TEXT_LEN)
	var/datum/secmate_participant/P = new(C.allocate_child_uid(), resolved_uid, resolved_name, resolved_job, role, clean_notes)
	C.participants += P
	C.version++
	secmate_record_activity(user, "Participant Added", "[resolved_name] ([role]) added to [C.case_code]", C)
	return list("ok" = TRUE, "message" = "Added [resolved_name] as [role].")

/proc/secmate_remove_case_participant(mob/user, datum/computer_file/data/security_case/C, participant_uid, obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: security access required.")
	if(!istype(C) || QDELETED(C))
		return list("ok" = FALSE, "message" = "Case not found.")
	for(var/datum/secmate_participant/P as anything in C.participants)
		if(P.uid == participant_uid)
			var/pname = P.name
			C.participants -= P
			qdel(P)
			C.version++
			secmate_record_activity(user, "Participant Removed", "[pname] removed from [C.case_code]", C)
			return list("ok" = TRUE, "message" = "Removed [pname] from case.")
	return list("ok" = FALSE, "message" = "Participant not found.")

/proc/secmate_add_case_material(mob/user, datum/computer_file/data/security_case/C, material_type, title, content, obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: security access required.")
	if(!istype(C) || QDELETED(C))
		return list("ok" = FALSE, "message" = "Case not found.")
	if(!(material_type in GLOB.secmate_material_types))
		return list("ok" = FALSE, "message" = "Invalid material type.")

	var/clean_title = secmate_sanitize_text(title, SECMATE_MAX_TITLE_LEN)
	var/clean_content = secmate_sanitize_text(content, SECMATE_MAX_TEXT_LEN)
	if(!length(clean_title) || !length(clean_content))
		return list("ok" = FALSE, "message" = "Material title and content are required.")

	var/list/identity = secmate_get_operator_identity(user)
	var/datum/secmate_material/M = new(C.allocate_child_uid(), material_type, clean_title, clean_content, identity["signature"], "[stationdate2text()] [stationtime2text()]")
	C.materials += M
	C.version++
	secmate_record_activity(user, "Material Added", "[material_type]: [clean_title] ([C.case_code])", C)
	return list("ok" = TRUE, "message" = "Material added to [C.case_code].")

/proc/secmate_remove_case_material(mob/user, datum/computer_file/data/security_case/C, material_uid, obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: security access required.")
	if(!istype(C) || QDELETED(C))
		return list("ok" = FALSE, "message" = "Case not found.")
	for(var/datum/secmate_material/M as anything in C.materials)
		if(M.uid == material_uid)
			var/mtitle = M.title
			var/mtype = M.material_type
			C.materials -= M
			qdel(M)
			C.version++
			secmate_record_activity(user, "Material Removed", "[mtype]: [mtitle] removed from [C.case_code]", C)
			return list("ok" = TRUE, "message" = "Removed material [mtitle] from [C.case_code].")
	return list("ok" = FALSE, "message" = "Material not found.")

/proc/secmate_delete_case(mob/user, datum/computer_file/data/security_case/C, obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: security access required.")
	if(!istype(C) || QDELETED(C) || !(C in GLOB.all_security_cases))
		return list("ok" = FALSE, "message" = "Case not found.")
	var/case_code = C.case_code
	var/case_title = C.title
	var/case_uid = C.uid
	for(var/wuid in C.linked_warrant_uids)
		var/datum/computer_file/data/warrant/W = secmate_find_warrant_by_uid(wuid)
		if(W && W.linked_case_uid == case_uid)
			W.linked_case_uid = 0
	for(var/puid in C.linked_punishment_uids)
		var/datum/computer_file/data/punishment/P = secmate_find_punishment_by_uid(puid)
		if(P && P.linked_case_uid == case_uid)
			P.linked_case_uid = 0
	secmate_record_activity(user, "Case Deleted", "[case_code]: [case_title] deleted")
	qdel(C)
	return list("ok" = TRUE, "message" = "Case [case_code] deleted.")

/proc/secmate_link_warrant_to_case(mob/user, datum/computer_file/data/security_case/C, datum/computer_file/data/warrant/W, obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: security access required.")
	if(!istype(C) || QDELETED(C) || !istype(W) || QDELETED(W))
		return list("ok" = FALSE, "message" = "Invalid case or warrant.")
	if(W.linked_case_uid && W.linked_case_uid != C.uid)
		var/datum/computer_file/data/security_case/old_case = secmate_find_case_by_uid(W.linked_case_uid)
		if(old_case)
			old_case.linked_warrant_uids -= W.uid
	W.linked_case_uid = C.uid
	C.linked_warrant_uids |= W.uid
	C.version++
	secmate_record_activity(user, "Warrant Linked", "Warrant #[W.uid] ([W.fields["namewarrant"]]) linked to [C.case_code]", C)
	return list("ok" = TRUE, "message" = "Warrant linked to [C.case_code].")

/proc/secmate_unlink_warrant_from_case(mob/user, datum/computer_file/data/security_case/C, warrant_uid, obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: security access required.")
	if(!istype(C) || QDELETED(C))
		return list("ok" = FALSE, "message" = "Case not found.")
	C.linked_warrant_uids -= warrant_uid
	var/datum/computer_file/data/warrant/W = secmate_find_warrant_by_uid(warrant_uid)
	if(W && W.linked_case_uid == C.uid)
		W.linked_case_uid = 0
	C.version++
	secmate_record_activity(user, "Warrant Unlinked", "Warrant #[warrant_uid] unlinked from [C.case_code]", C)
	return list("ok" = TRUE, "message" = "Warrant unlinked from [C.case_code].")

/proc/secmate_link_punishment_to_case(mob/user, datum/computer_file/data/security_case/C, datum/computer_file/data/punishment/P, obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: security access required.")
	if(!istype(C) || QDELETED(C) || !istype(P) || QDELETED(P))
		return list("ok" = FALSE, "message" = "Invalid case or punishment.")
	if(P.linked_case_uid && P.linked_case_uid != C.uid)
		var/datum/computer_file/data/security_case/old_case = secmate_find_case_by_uid(P.linked_case_uid)
		if(old_case)
			old_case.linked_punishment_uids -= P.uid
	P.linked_case_uid = C.uid
	C.linked_punishment_uids |= P.uid
	C.version++
	secmate_record_activity(user, "Punishment Linked", "Punishment #[P.uid] ([P.fields["offender_name"]]) linked to [C.case_code]", C)
	return list("ok" = TRUE, "message" = "Punishment linked to [C.case_code].")

/proc/secmate_unlink_punishment_from_case(mob/user, datum/computer_file/data/security_case/C, punishment_uid, obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: security access required.")
	if(!istype(C) || QDELETED(C))
		return list("ok" = FALSE, "message" = "Case not found.")
	C.linked_punishment_uids -= punishment_uid
	var/datum/computer_file/data/punishment/P = secmate_find_punishment_by_uid(punishment_uid)
	if(P && P.linked_case_uid == C.uid)
		P.linked_case_uid = 0
	C.version++
	secmate_record_activity(user, "Punishment Unlinked", "Punishment #[punishment_uid] unlinked from [C.case_code]", C)
	return list("ok" = TRUE, "message" = "Punishment unlinked from [C.case_code].")
