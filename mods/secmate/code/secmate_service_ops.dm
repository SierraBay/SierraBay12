/proc/secmate_find_warrant_by_uid(uid)
	RETURN_TYPE(/datum/computer_file/data/warrant)
	if(!isnum(uid) || uid <= 0)
		return null
	for(var/datum/computer_file/data/warrant/W as anything in GLOB.all_warrants)
		if(W.uid == uid)
			return W
	return null

/proc/secmate_find_punishment_by_uid(uid)
	RETURN_TYPE(/datum/computer_file/data/punishment)
	if(!isnum(uid) || uid <= 0)
		return null
	for(var/datum/computer_file/data/punishment/P as anything in GLOB.all_punishments)
		if(P.uid == uid)
			return P
	return null

/proc/secmate_find_human_by_name(target_name)
	RETURN_TYPE(/mob/living/carbon/human)
	if(!istext(target_name) || !length(target_name))
		return null
	var/decoded_target = html_decode(target_name)
	for(var/mob/living/carbon/human/H as anything in GLOB.human_mobs)
		if(H.real_name == target_name || H.real_name == decoded_target)
			return H
	return null

/proc/secmate_save_warrant(mob/user, datum/computer_file/data/warrant/W, list/payload, expected_version = null, obj/computer = null, broadcast_source = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: Unable to locate ID with appropriate access.")

	var/is_new = !istype(W)
	if(!is_new)
		if(QDELETED(W) || !(W in GLOB.all_warrants))
			return list("ok" = FALSE, "message" = "Warrant record no longer exists.")
		if(isnum(expected_version) && W.version != expected_version)
			return list("ok" = FALSE, "message" = "Conflict: warrant was modified by another operator. Reload and try again.")

	var/wtype = payload["arrestsearch"] == "search" ? "search" : "arrest"
	var/datum/computer_file/report/crew_record/CR = secmate_find_crew_record_by_uid(text2num(payload["crew_record_uid"]))
	var/new_name = CR ? html_decode(CR.get_name()) : secmate_sanitize_text(payload["namewarrant"], SECMATE_MAX_NAME_LEN)
	var/new_job = CR ? (html_decode(CR.get_job()) || "N/A") : (secmate_sanitize_text(payload["jobwarrant"], SECMATE_MAX_NAME_LEN) || "N/A")
	var/new_charges = secmate_sanitize_text(payload["charges"], SECMATE_MAX_TEXT_LEN)

	if(!length(new_name))
		new_name = "Unknown"
	if(!length(new_charges))
		new_charges = wtype == "arrest" ? "No charges present" : "No reason given"

	if(is_new)
		W = new()
		W.fields["auth"] = "Unauthorized"
		W.fields["idauth"] = "Unauthorized"
		W.fields["access"] = list()
		W.fields["namewarrant"] = new_name
		W.fields["jobwarrant"] = new_job
		W.fields["charges"] = new_charges
		W.fields["arrestsearch"] = wtype
	else
		var/changed_substantial = (W.fields["namewarrant"] != new_name || W.fields["jobwarrant"] != new_job || W.fields["charges"] != new_charges || W.fields["arrestsearch"] != wtype)
		var/was_authorized = (W.fields["auth"] != "Unauthorized" || W.fields["idauth"] != "Unauthorized")
		W.fields["namewarrant"] = new_name
		W.fields["jobwarrant"] = new_job
		W.fields["charges"] = new_charges
		W.fields["arrestsearch"] = wtype
		if(changed_substantial && was_authorized)
			W.fields["auth"] = "Unauthorized"
			W.fields["idauth"] = "Unauthorized"
			W.fields["access"] = list()
			secmate_record_activity(user, "Warrant Authorization Revoked", "Substantial fields modified on Warrant #[W.uid] ([new_name])", secmate_find_case_by_uid(W.linked_case_uid))
		W.version++

	var/case_uid = text2num(payload["linked_case_uid"])
	if(isnum(case_uid) && case_uid > 0)
		var/datum/computer_file/data/security_case/C = secmate_find_case_by_uid(case_uid)
		if(C)
			secmate_link_warrant_to_case(user, C, W, computer)
	else if(!is_new && W.linked_case_uid)
		var/datum/computer_file/data/security_case/old_case = secmate_find_case_by_uid(W.linked_case_uid)
		if(old_case)
			secmate_unlink_warrant_from_case(user, old_case, W.uid, computer)

	var/hud_target = broadcast_source || computer
	broadcast_security_hud_message("\A [wtype] warrant for <b>[secmate_escape_html(new_name)]</b> has been [is_new ? "uploaded" : "edited"].", hud_target)
	secmate_record_activity(user, is_new ? "Warrant Created" : "Warrant Updated", "[capitalize(wtype)] warrant #[W.uid] for [new_name]", secmate_find_case_by_uid(W.linked_case_uid))
	return list("ok" = TRUE, "warrant" = W, "message" = "Warrant for [new_name] saved.")

/proc/secmate_authorize_warrant(mob/user, datum/computer_file/data/warrant/W, obj/computer = null, broadcast_source = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: Unable to locate ID with appropriate access.")
	if(!istype(W) || QDELETED(W) || !(W in GLOB.all_warrants))
		return list("ok" = FALSE, "message" = "Warrant not found.")

	var/list/identity = secmate_get_operator_identity(user)
	W.fields["auth"] = identity["signature"]
	W.version++
	var/hud_target = broadcast_source || computer
	broadcast_security_hud_message("\A [W.fields["arrestsearch"]] warrant for <b>[secmate_escape_html(W.fields["namewarrant"])]</b> has been authorized by [secmate_escape_html(identity["name"])].", hud_target)
	secmate_record_activity(user, "Warrant Authorized", "Warrant #[W.uid] for [W.fields["namewarrant"]] authorized", secmate_find_case_by_uid(W.linked_case_uid))
	return list("ok" = TRUE, "message" = "Warrant authorized.")

/proc/secmate_grant_warrant_access(mob/user, datum/computer_file/data/warrant/W, obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: Unable to locate ID with appropriate access.")
	if(!istype(W) || QDELETED(W) || !(W in GLOB.all_warrants))
		return list("ok" = FALSE, "message" = "Warrant not found.")
	if(W.fields["arrestsearch"] == "search")
		return list("ok" = FALSE, "message" = "Access authorization is only available for arrest warrants.")

	var/datum/job/J = SSjobs.get_by_title(W.fields["jobwarrant"])
	if(!J)
		return list("ok" = FALSE, "message" = "Lookup error: Unable to locate specified job in access database.")

	var/datum/computer_file/report/crew_record/warrant_subject
	var/target_warrant_name = html_decode(W.fields["namewarrant"])
	var/target_warrant_job = html_decode(W.fields["jobwarrant"])
	for(var/datum/computer_file/report/crew_record/CR as anything in GLOB.all_crew_records)
		if(html_decode(CR.get_name()) == target_warrant_name && html_decode(CR.get_job()) == target_warrant_job)
			warrant_subject = CR
			break
	if(!warrant_subject)
		return list("ok" = FALSE, "message" = "Lookup error: Unable to locate specified personnel in crew records.")

	var/list/warrant_access = J.get_access()
	if(!secmate_can_grant_warrant_access(user, warrant_access))
		return list("ok" = FALSE, "message" = "Authentication error: ID lacks access_change_ids or required target accesses.")

	warrant_access.Remove(get_region_accesses(ACCESS_REGION_COMMAND))
	var/list/identity = secmate_get_operator_identity(user)
	W.fields["idauth"] = identity["signature"]
	W.fields["access"] = warrant_access
	W.version++
	secmate_record_activity(user, "Warrant Access Granted", "Additional access authorized on Warrant #[W.uid] ([W.fields["namewarrant"]])", secmate_find_case_by_uid(W.linked_case_uid))
	return list("ok" = TRUE, "message" = "Warrant access authorized.")

/proc/secmate_archive_warrant(mob/user, datum/computer_file/data/warrant/W, archived, obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: Unable to locate ID with appropriate access.")
	if(!istype(W) || QDELETED(W) || !(W in GLOB.all_warrants))
		return list("ok" = FALSE, "message" = "Warrant not found.")
	W.archived = !!archived
	W.version++
	var/action = W.archived ? "Warrant Archived" : "Warrant Restored"
	secmate_record_activity(user, action, "Warrant #[W.uid] ([W.fields["namewarrant"]])", secmate_find_case_by_uid(W.linked_case_uid))
	return list("ok" = TRUE, "message" = W.archived ? "Warrant archived." : "Warrant restored.")

/proc/secmate_delete_warrant(mob/user, datum/computer_file/data/warrant/W, obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: Unable to locate ID with appropriate access.")
	if(!istype(W) || QDELETED(W) || !(W in GLOB.all_warrants))
		return list("ok" = FALSE, "message" = "Warrant not found.")
	var/datum/computer_file/data/security_case/linked_case = secmate_find_case_by_uid(W.linked_case_uid)
	var/wname = W.fields["namewarrant"]
	var/wuid = W.uid
	if(linked_case)
		linked_case.linked_warrant_uids -= wuid
	GLOB.all_warrants -= W
	secmate_record_activity(user, "Warrant Deleted", "Warrant #[wuid] ([wname]) deleted", linked_case)
	qdel(W)
	return list("ok" = TRUE, "message" = "Warrant deleted.")

// Printed warrants are longer than the default paper window, so open it taller.
/obj/item/paper/secmate_warrant
	var/window_size = "480x560"

/obj/item/paper/secmate_warrant/show_content(mob/user, force, editable)
	if(user)
		show_browser(user, "", "window=[name];size=[window_size]")
	return ..()

/proc/secmate_warrant_to_text(datum/computer_file/data/warrant/W)
	if(!istype(W))
		return ""
	var/wtype = secmate_escape_pencode(capitalize(W.fields["arrestsearch"]))
	var/wname = secmate_escape_pencode(W.fields["namewarrant"])
	var/wjob = secmate_escape_pencode(W.fields["jobwarrant"])
	var/wcharges = secmate_escape_pencode(W.fields["charges"])
	var/wauth = secmate_escape_pencode(W.fields["auth"])
	var/widauth = secmate_escape_pencode(W.fields["idauth"])
	var/is_search = W.fields["arrestsearch"] == "search"
	var/datum/computer_file/data/security_case/linked_case = secmate_find_case_by_uid(W.linked_case_uid)
	var/wcase = linked_case ? secmate_escape_pencode(linked_case.case_code) : "None"
	. = "\[center]\[large]\[b][GLOB.using_map.station_name] [wtype] Warrant\[/b]\[/large]\[/center]\n\[b]System: \[/b][GLOB.using_map.system_name]"
	. += "\n\[b]Warrant: \[/b]#[W.uid]"
	. += "\n\n\[b][is_search ? "Suspect Name / Location" : "Suspect Name"]: \[/b][wname]"
	. += "\n\[b]Position: \[/b][wjob]"
	. += "\n\[b][is_search ? "Reason" : "Charges"]: \[/b][wcharges]"
	. += "\n\[b]Linked Case: \[/b][wcase]"
	. += "\n\n\[b]Authorized by: \[/b][wauth]"
	if(!is_search)
		. += "\n\[b]Access authorized by: \[/b][widauth]"
	. += "\n\n\[small]THIS WARRANT IS ONLY VALID WITH PROPER AUTHORIZATION FROM AN APPROPRIATE HEAD OF STAFF ONBOARD THE VESSEL OR AS EXCEPTED IN SOLGOV OR CORPORATE LAW. THIS PAPER IS DESIGNED FOR RECORDKEEPING PURPOSES ONLY AND SHOULD NOT BE PRESENTED TO THE SUSPECT.\[/small]"

/proc/secmate_collect_fine(mob/user, datum/computer_file/data/punishment/P)
	if(!istype(P) || QDELETED(P))
		return list("ok" = FALSE, "message" = "Punishment record not found.")
	if(P.fine_paid)
		return list("ok" = FALSE, "message" = "Fine has already been collected for this punishment.")
	if(P.fine_processing)
		return list("ok" = FALSE, "message" = "Fine transaction is already in progress.")

	var/amount = text2num(P.fields["fine_amount"])
	if(!isnum(amount) || amount <= 0 || amount > SECMATE_MAX_FINE)
		P.fine_payment_status = FINE_STATUS_FAILED
		return list("ok" = FALSE, "message" = "Invalid fine amount - nothing was charged.")

	var/mob/living/carbon/human/H = secmate_find_human_by_name(P.fields["offender_name"])
	if(!H)
		P.fine_payment_status = FINE_STATUS_FAILED
		return list("ok" = FALSE, "message" = "Unable to locate [P.fields["offender_name"]] to charge the fine.")

	var/obj/item/card/id/id_card = H.GetIdCard()
	if(!istype(id_card))
		P.fine_payment_status = FINE_STATUS_FAILED
		return list("ok" = FALSE, "message" = "[P.fields["offender_name"]] isn't carrying an ID - unable to charge the fine.")

	var/datum/money_account/payer = get_account(id_card.associated_account_number)
	if(!payer)
		P.fine_payment_status = FINE_STATUS_FAILED
		return list("ok" = FALSE, "message" = "[P.fields["offender_name"]] has no linked bank account - unable to charge the fine.")

	var/datum/job/security_job_ref = /datum/job/officer
	var/datum/money_account/security_account = department_accounts[initial(security_job_ref.department)]
	if(!security_account)
		P.fine_payment_status = FINE_STATUS_FAILED
		return list("ok" = FALSE, "message" = "Unable to locate the Security department account - unable to charge the fine.")

	if(payer.money < amount)
		P.fine_payment_status = FINE_STATUS_FAILED
		return list("ok" = FALSE, "message" = "[P.fields["offender_name"]] only has [GLOB.using_map.local_currency_name_short][payer.money], not enough to cover the [GLOB.using_map.local_currency_name_short][amount] fine.")

	P.fine_processing = TRUE
	var/paid = payer.transfer(security_account, amount, "Fine: [P.fields["charges"]]")
	P.fine_processing = FALSE
	if(!paid)
		P.fine_payment_status = FINE_STATUS_FAILED
		return list("ok" = FALSE, "message" = "Bank transfer failed for [P.fields["offender_name"]].")

	P.fine_paid = TRUE
	P.fine_payment_status = FINE_STATUS_PAID
	secmate_record_activity(user, "Fine Collected", "[GLOB.using_map.local_currency_name_short][amount] collected from [P.fields["offender_name"]]", secmate_find_case_by_uid(P.linked_case_uid))
	return list("ok" = TRUE, "message" = "[GLOB.using_map.local_currency_name_short][amount] transferred from [P.fields["offender_name"]]'s account to Security.")

/proc/secmate_save_punishment(mob/user, datum/computer_file/data/punishment/P, list/payload, expected_version = null, obj/computer = null, broadcast_source = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: Unable to locate ID with appropriate access.")

	var/is_new = !istype(P)
	if(!is_new)
		if(QDELETED(P) || !(P in GLOB.all_punishments))
			return list("ok" = FALSE, "message" = "Punishment record no longer exists.")
		if(isnum(expected_version) && P.version != expected_version)
			return list("ok" = FALSE, "message" = "Conflict: punishment record was modified by another operator. Reload and try again.")

	var/ptype = payload["type"]
	if(!(ptype in GLOB.punishment_types))
		return list("ok" = FALSE, "message" = "Invalid punishment type.")

	var/datum/computer_file/report/crew_record/CR = secmate_find_crew_record_by_uid(text2num(payload["crew_record_uid"]))
	var/offender_name = CR ? html_decode(CR.get_name()) : secmate_sanitize_text(payload["offender_name"], SECMATE_MAX_NAME_LEN)
	var/offender_job = CR ? (html_decode(CR.get_job()) || "N/A") : (secmate_sanitize_text(payload["offender_job"], SECMATE_MAX_NAME_LEN) || "N/A")
	var/charges = secmate_sanitize_text(payload["charges"], SECMATE_MAX_TEXT_LEN)
	var/notes = secmate_sanitize_text(payload["notes"], SECMATE_MAX_TEXT_LEN)
	var/crim_status = (payload["criminal_status"] in GLOB.security_statuses) ? payload["criminal_status"] : GLOB.default_security_status

	var/brig_min = text2num(payload["brig_minutes"])
	brig_min = isnum(brig_min) ? clamp(round(brig_min), 0, SECMATE_MAX_BRIG_MINUTES) : 0
	var/fine_amt = text2num(payload["fine_amount"])
	fine_amt = isnum(fine_amt) ? clamp(round(fine_amt), 0, SECMATE_MAX_FINE) : 0

	if(!length(offender_name))
		offender_name = "Unknown"
	if(!length(charges))
		charges = "No charges specified"

	if(is_new)
		P = new()
		P.fields["authorized_by"] = "Unauthorized"
		P.fields["issued"] = "[stationdate2text()] [stationtime2text()]"
		P.fine_paid = FALSE
		P.fine_payment_status = (ptype == "Fine" && fine_amt > 0) ? FINE_STATUS_UNPAID : FINE_STATUS_NA
	else
		P.version++
		if(ptype == "Fine" && !P.fine_paid && fine_amt > 0 && P.fine_payment_status == FINE_STATUS_NA)
			P.fine_payment_status = FINE_STATUS_UNPAID

	P.fields["offender_name"] = offender_name
	P.fields["offender_job"] = offender_job
	P.fields["type"] = ptype
	P.fields["charges"] = charges
	P.fields["brig_minutes"] = brig_min > 0 ? "[brig_min]" : ""
	P.fields["fine_amount"] = fine_amt > 0 ? "[fine_amt]" : ""
	P.fields["notes"] = notes
	P.fields["criminal_status"] = crim_status

	var/case_uid = text2num(payload["linked_case_uid"])
	if(isnum(case_uid) && case_uid > 0)
		var/datum/computer_file/data/security_case/C = secmate_find_case_by_uid(case_uid)
		if(C)
			secmate_link_punishment_to_case(user, C, P, computer)
	else if(!is_new && P.linked_case_uid)
		var/datum/computer_file/data/security_case/old_case = secmate_find_case_by_uid(P.linked_case_uid)
		if(old_case)
			secmate_unlink_punishment_from_case(user, old_case, P.uid, computer)

	var/extra_msg = ""
	if(is_new && ptype == "Fine" && fine_amt > 0 && !P.fine_paid)
		var/list/fine_res = secmate_collect_fine(user, P)
		extra_msg = " ([fine_res["message"]])"

	var/hud_target = broadcast_source || computer
	broadcast_security_hud_message("\A punishment ([secmate_escape_html(ptype)]) has been [is_new ? "issued to" : "updated for"] <b>[secmate_escape_html(offender_name)]</b>.", hud_target)
	secmate_record_activity(user, is_new ? "Punishment Issued" : "Punishment Updated", "[ptype] #[P.uid] for [offender_name]", secmate_find_case_by_uid(P.linked_case_uid))
	return list("ok" = TRUE, "punishment" = P, "message" = "Punishment record for [offender_name] saved.[extra_msg]")

/proc/secmate_authorize_punishment(mob/user, datum/computer_file/data/punishment/P, obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: Unable to locate ID with appropriate access.")
	if(!istype(P) || QDELETED(P) || !(P in GLOB.all_punishments))
		return list("ok" = FALSE, "message" = "Punishment record not found.")
	var/list/identity = secmate_get_operator_identity(user)
	P.fields["authorized_by"] = identity["signature"]
	P.version++
	secmate_record_activity(user, "Punishment Authorized", "Punishment #[P.uid] for [P.fields["offender_name"]] authorized", secmate_find_case_by_uid(P.linked_case_uid))
	return list("ok" = TRUE, "message" = "Punishment authorized.")

/proc/secmate_set_punishment_status(mob/user, datum/computer_file/data/punishment/P, new_status, obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: Unable to locate ID with appropriate access.")
	if(!istype(P) || QDELETED(P) || !(P in GLOB.all_punishments))
		return list("ok" = FALSE, "message" = "Punishment record not found.")
	if(!(new_status in GLOB.punishment_statuses))
		return list("ok" = FALSE, "message" = "Invalid punishment status.")
	var/old_status = P.status
	P.status = new_status
	P.version++
	secmate_record_activity(user, "Punishment Status Changed", "Punishment #[P.uid] ([P.fields["offender_name"]]): [old_status] -> [new_status]", secmate_find_case_by_uid(P.linked_case_uid))
	return list("ok" = TRUE, "message" = "Punishment status set to [new_status].")

/proc/secmate_sync_criminal_status(mob/user, offender_name, new_status, obj/computer = null)
	if(!secmate_can_sync_criminal_status(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: Brig access required to update criminal status.")
	if(!(new_status in GLOB.security_statuses))
		return list("ok" = FALSE, "message" = "Invalid criminal status.")
	var/decoded_name = html_decode(offender_name)
	var/datum/computer_file/report/crew_record/CR = get_crewmember_record(decoded_name) || get_crewmember_record(offender_name)
	if(!CR)
		return list("ok" = FALSE, "message" = "No matching crew record found for [decoded_name].")
	CR.set_criminalStatus(new_status)
	var/mob/living/carbon/human/H = secmate_find_human_by_name(decoded_name)
	if(H)
		SET_BIT(H.hud_updateflag, WANTED_HUD)
		H.handle_regular_hud_updates()
	secmate_record_activity(user, "Criminal Status Updated", "[decoded_name] set to [new_status]")
	return list("ok" = TRUE, "message" = "Crew record updated to reflect criminal status: [new_status].")

/proc/secmate_delete_punishment(mob/user, datum/computer_file/data/punishment/P, obj/computer = null)
	if(!secmate_can_edit_security(user, computer))
		return list("ok" = FALSE, "message" = "Authentication error: Unable to locate ID with appropriate access.")
	if(!istype(P) || QDELETED(P) || !(P in GLOB.all_punishments))
		return list("ok" = FALSE, "message" = "Punishment record not found.")
	var/datum/computer_file/data/security_case/linked_case = secmate_find_case_by_uid(P.linked_case_uid)
	var/oname = P.fields["offender_name"]
	var/puid = P.uid
	if(linked_case)
		linked_case.linked_punishment_uids -= puid
	GLOB.all_punishments -= P
	secmate_record_activity(user, "Punishment Deleted", "Punishment #[puid] ([oname]) deleted", linked_case)
	qdel(P)
	return list("ok" = TRUE, "message" = "Punishment record deleted.")

/proc/secmate_punishment_to_text(datum/computer_file/data/punishment/P)
	if(!istype(P))
		return ""
	. = "\[center]\[h3][GLOB.using_map.station_name] Notice of Punishment\[/center]\[/h3] \[b]System: \[/b][GLOB.using_map.system_name]"
	. += "\n\n\[b]Offender: \[/b][secmate_escape_pencode(P.fields["offender_name"])]"
	. += "\n\[b]Position: \[/b][secmate_escape_pencode(P.fields["offender_job"])]"
	. += "\n\[b]Punishment Type: \[/b][secmate_escape_pencode(P.fields["type"])]"
	. += "\n\[b]Charges: \[/b][secmate_escape_pencode(P.fields["charges"])]"
	if(text2num(P.fields["brig_minutes"]) > 0)
		. += "\n\[b]Brig Sentence: \[/b][secmate_escape_pencode(P.fields["brig_minutes"])] minutes"
	if(text2num(P.fields["fine_amount"]) > 0)
		. += "\n\[b]Fine Amount: \[/b][GLOB.using_map.local_currency_name_short][secmate_escape_pencode(P.fields["fine_amount"])] ([secmate_escape_pencode(P.fine_payment_status)])"
	if(length(P.fields["notes"]))
		. += "\n\[b]Notes: \[/b][secmate_escape_pencode(P.fields["notes"])]"
	. += "\n\n\[b]Issued: \[/b][secmate_escape_pencode(P.fields["issued"])]"
	. += "\n\[b]Status: \[/b][secmate_escape_pencode(P.status)]"
	. += "\n\[b]Authorized by: \[/b][secmate_escape_pencode(P.fields["authorized_by"])]"

/proc/secmate_authorize_weapon(mob/user, obj/computer, gun_ref, mode_index, do_authorize)
	if(!secmate_can_manage_force_auth(user, computer))
		return list("ok" = FALSE, "message" = "Authentication or hardware error: Armory access on a console/laptop required.")
	var/atom/movable/AM = computer
	if(!istype(AM))
		return list("ok" = FALSE, "message" = "Invalid host device.")
	var/obj/item/gun/G = locate(gun_ref) in GLOB.secure_weapons
	if(!istype(G) || QDELETED(G))
		return list("ok" = FALSE, "message" = "Weapon not found in secure weapons registry.")
	var/turf/T = get_turf(G)
	var/list/zlevels = GetConnectedZlevels(AM.z)
	if(!T || !(T.z in zlevels))
		return list("ok" = FALSE, "message" = "Weapon is out of range.")
	if(!isnum(mode_index) || mode_index < 1 || mode_index > length(G.firemodes) || mode_index > length(G.authorized_modes))
		return list("ok" = FALSE, "message" = "Invalid firemode index.")
	if(G.authorized_modes[mode_index] == ALWAYS_AUTHORIZED)
		return list("ok" = FALSE, "message" = "This firemode is always authorized and cannot be toggled.")

	var/auth_bool = !!do_authorize
	if(!G.authorize(mode_index, auth_bool))
		return list("ok" = FALSE, "message" = "Weapon authorization state unchanged.")

	var/datum/firemode/FM = G.firemodes[mode_index]
	var/list/identity = secmate_get_operator_identity(user)
	var/action_label = auth_bool ? "Authorized" : "Revoked"
	var/list/entry = list(
		"timestamp" = "[stationdate2text()] [stationtime2text()]",
		"operator" = identity["signature"],
		"weapon" = "[G.name]",
		"owner" = G.registered_owner || "Unregistered",
		"mode" = FM ? FM.name : "Mode #[mode_index]",
		"action" = action_label,
	)
	GLOB.secmate_force_auth_log.Insert(1, list(entry))
	if(length(GLOB.secmate_force_auth_log) > SECMATE_MAX_LOG_ENTRIES)
		GLOB.secmate_force_auth_log.Cut(SECMATE_MAX_LOG_ENTRIES + 1)
	secmate_record_activity(user, "Force Auth [action_label]", "[G.name] ([FM ? FM.name : mode_index])")
	return list("ok" = TRUE, "message" = "[G.name] mode '[FM ? FM.name : mode_index]' [lowertext(action_label)].")
