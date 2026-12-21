/datum/computer_file/program/secmate
	filename = "secmate"
	filedesc = "SecMate"
	extended_desc = "Integrated security records and operations management system."
	size = 10
	program_icon_state = "security"
	program_key_state = "security_key"
	program_menu_icon = "shield"
	requires_ntnet = TRUE
	available_on_ntnet = TRUE
	required_access = access_security
	nanomodule_path = /datum/nano_module/program/secmate
	category = PROG_SEC

/datum/nano_module/program/secmate
	name = "SecMate"
	available_to_ai = TRUE
	var/active_tab = "overview"
	var/selected_case_uid = 0
	var/selected_warrant_uid = 0
	var/selected_punishment_uid = 0
	var/selected_person_uid = 0
	var/feedback_message = null
	var/feedback_type = "info"

/datum/nano_module/program/secmate/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/secmate/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "SecMate", name)
		ui.open()

/datum/nano_module/program/secmate/tgui_static_data(mob/user)
	var/list/data = list()
	data["case_statuses"] = GLOB.secmate_case_statuses
	data["case_roles"] = GLOB.secmate_case_roles
	data["material_types"] = GLOB.secmate_material_types
	data["punishment_types"] = GLOB.punishment_types
	data["punishment_statuses"] = GLOB.punishment_statuses
	data["security_statuses"] = GLOB.security_statuses
	data["station_name"] = GLOB.using_map.station_name
	data["system_name"] = GLOB.using_map.system_name
	data["currency_symbol"] = GLOB.using_map.local_currency_name_short
	return data

/datum/nano_module/program/secmate/proc/set_feedback(list/res)
	if(!islist(res))
		return
	feedback_message = res["message"]
	feedback_type = res["ok"] ? "good" : "bad"

/datum/nano_module/program/secmate/tgui_data(mob/user)
	var/list/data = get_ntos_header_data(user)
	var/obj/host_obj = nano_host()
	var/list/perms = secmate_build_permissions_payload(user, host_obj)

	if(active_tab == "force_auth" && !perms["can_manage_force_auth"])
		active_tab = "overview"

	data["permissions"] = perms
	data["active_tab"] = active_tab
	data["has_printer"] = !!program?.computer?.get_component(PART_PRINTER)
	data["feedback_message"] = feedback_message
	data["feedback_type"] = feedback_type

	data["crew_list"] = (active_tab in list("cases", "warrants", "punishments", "personnel")) ? build_crew_list_data(perms["can_view_personnel"]) : list()
	data["warrants"] = build_warrants_summary()
	data["selected_warrant"] = active_tab == "warrants" ? build_warrant_detail(secmate_find_warrant_by_uid(selected_warrant_uid)) : null
	data["punishments"] = build_punishments_summary()
	data["selected_punishment"] = active_tab == "punishments" ? build_punishment_detail(secmate_find_punishment_by_uid(selected_punishment_uid)) : null

	if(perms["can_view_cases"])
		data["cases"] = build_cases_summary()
		data["selected_case"] = active_tab == "cases" ? build_case_detail(secmate_find_case_by_uid(selected_case_uid)) : null
		data["activity_log"] = active_tab == "overview" ? GLOB.secmate_activity_log.Copy(1, min(length(GLOB.secmate_activity_log) + 1, 51)) : list()
		data["active_brig_timers"] = active_tab == "overview" ? build_brig_timers_summary() : list()
	else
		data["cases"] = list()
		data["selected_case"] = null
		data["activity_log"] = list()
		data["active_brig_timers"] = list()

	if(active_tab == "personnel" && perms["can_view_personnel"])
		data["selected_person"] = build_person_detail(secmate_find_crew_record_by_uid(selected_person_uid))
	else
		data["selected_person"] = null

	if(active_tab == "force_auth" && perms["can_manage_force_auth"])
		data["force_auth"] = build_force_auth_data(host_obj)
		data["force_auth_log"] = GLOB.secmate_force_auth_log.Copy(1, min(length(GLOB.secmate_force_auth_log) + 1, 51))
	else
		data["force_auth"] = null
		data["force_auth_log"] = null

	return data

/datum/nano_module/program/secmate/proc/build_crew_list_data(include_status)
	var/list/out = list()
	for(var/datum/computer_file/report/crew_record/CR as anything in GLOB.all_crew_records)
		out += list(list(
			"uid" = CR.uid,
			"name" = html_decode(CR.get_name()),
			"job" = html_decode(CR.get_job()) || "N/A",
			"criminal_status" = include_status ? CR.get_criminalStatus() : null,
		))
	return out

/datum/nano_module/program/secmate/proc/build_cases_summary()
	var/list/out = list()
	for(var/datum/computer_file/data/security_case/C as anything in GLOB.all_security_cases)
		out += list(list(
			"uid" = C.uid,
			"case_code" = C.case_code,
			"title" = C.title,
			"status" = C.status,
			"lead_officer" = C.lead_officer,
			"created_at" = C.created_at,
			"participant_count" = length(C.participants),
			"warrant_count" = length(C.linked_warrant_uids),
			"punishment_count" = length(C.linked_punishment_uids),
			"version" = C.version,
		))
	return out

/datum/nano_module/program/secmate/proc/build_case_detail(datum/computer_file/data/security_case/C)
	if(!istype(C) || QDELETED(C))
		return null
	var/list/parts = list()
	for(var/datum/secmate_participant/P as anything in C.participants)
		parts += list(list(
			"uid" = P.uid,
			"crew_record_uid" = P.crew_record_uid,
			"name" = html_decode(P.name),
			"job" = html_decode(P.job),
			"role" = P.role,
			"notes" = P.notes,
		))
	var/list/mats = list()
	for(var/datum/secmate_material/M as anything in C.materials)
		mats += list(list(
			"uid" = M.uid,
			"material_type" = M.material_type,
			"title" = M.title,
			"content" = M.content,
			"author_name" = M.author_name,
			"created_at" = M.created_at,
		))
	var/list/linked_warrants = list()
	for(var/wuid in C.linked_warrant_uids)
		var/datum/computer_file/data/warrant/W = secmate_find_warrant_by_uid(wuid)
		if(W)
			linked_warrants += list(list(
				"uid" = W.uid,
				"namewarrant" = html_decode(W.fields["namewarrant"]),
				"arrestsearch" = W.fields["arrestsearch"],
				"auth" = W.fields["auth"],
				"archived" = !!W.archived,
			))
	var/list/linked_punishments = list()
	for(var/puid in C.linked_punishment_uids)
		var/datum/computer_file/data/punishment/P = secmate_find_punishment_by_uid(puid)
		if(P)
			linked_punishments += list(list(
				"uid" = P.uid,
				"offender_name" = html_decode(P.fields["offender_name"]),
				"type" = P.fields["type"],
				"status" = P.status,
				"authorized_by" = P.fields["authorized_by"],
			))
	return list(
		"uid" = C.uid,
		"case_code" = C.case_code,
		"title" = C.title,
		"created_at" = C.created_at,
		"author_name" = C.author_name,
		"lead_officer" = C.lead_officer,
		"status" = C.status,
		"summary" = C.summary,
		"alleged_violations" = C.alleged_violations,
		"notes" = C.notes,
		"version" = C.version,
		"participants" = parts,
		"materials" = mats,
		"linked_warrants" = linked_warrants,
		"linked_punishments" = linked_punishments,
		"activity_log" = C.activity_log,
	)

/datum/nano_module/program/secmate/proc/build_warrants_summary()
	var/list/out = list()
	for(var/datum/computer_file/data/warrant/W as anything in GLOB.all_warrants)
		var/charges = W.fields["charges"]
		if(length(charges) > 60)
			charges = copytext(charges, 1, 60) + "..."
		out += list(list(
			"uid" = W.uid,
			"namewarrant" = html_decode(W.fields["namewarrant"]),
			"jobwarrant" = html_decode(W.fields["jobwarrant"]),
			"charges_short" = charges,
			"arrestsearch" = W.fields["arrestsearch"],
			"auth" = W.fields["auth"],
			"idauth" = W.fields["idauth"],
			"archived" = !!W.archived,
			"linked_case_uid" = W.linked_case_uid,
			"version" = W.version,
		))
	return out

/datum/nano_module/program/secmate/proc/build_warrant_detail(datum/computer_file/data/warrant/W)
	if(!istype(W) || QDELETED(W))
		return null
	var/list/access_names = list()
	var/list/acc = W.fields["access"]
	if(islist(acc))
		for(var/a in acc)
			var/desc = get_access_desc(a)
			if(desc)
				access_names += desc
	var/datum/computer_file/data/security_case/linked_case = secmate_find_case_by_uid(W.linked_case_uid)
	return list(
		"uid" = W.uid,
		"namewarrant" = html_decode(W.fields["namewarrant"]),
		"jobwarrant" = html_decode(W.fields["jobwarrant"]),
		"charges" = W.fields["charges"],
		"arrestsearch" = W.fields["arrestsearch"],
		"auth" = W.fields["auth"],
		"idauth" = W.fields["idauth"],
		"access_names" = access_names,
		"archived" = !!W.archived,
		"linked_case_uid" = W.linked_case_uid,
		"linked_case_code" = linked_case ? linked_case.case_code : null,
		"version" = W.version,
	)

/datum/nano_module/program/secmate/proc/build_punishments_summary()
	var/list/out = list()
	for(var/datum/computer_file/data/punishment/P as anything in GLOB.all_punishments)
		var/charges = P.fields["charges"]
		if(length(charges) > 60)
			charges = copytext(charges, 1, 60) + "..."
		out += list(list(
			"uid" = P.uid,
			"offender_name" = html_decode(P.fields["offender_name"]),
			"offender_job" = html_decode(P.fields["offender_job"]),
			"type" = P.fields["type"],
			"charges_short" = charges,
			"brig_minutes" = P.fields["brig_minutes"],
			"fine_amount" = P.fields["fine_amount"],
			"fine_paid" = !!P.fine_paid,
			"fine_payment_status" = P.fine_payment_status,
			"authorized_by" = P.fields["authorized_by"],
			"issued" = P.fields["issued"],
			"status" = P.status,
			"linked_case_uid" = P.linked_case_uid,
			"version" = P.version,
		))
	return out

/datum/nano_module/program/secmate/proc/build_punishment_detail(datum/computer_file/data/punishment/P)
	if(!istype(P) || QDELETED(P))
		return null
	var/datum/computer_file/data/security_case/linked_case = secmate_find_case_by_uid(P.linked_case_uid)
	return list(
		"uid" = P.uid,
		"offender_name" = html_decode(P.fields["offender_name"]),
		"offender_job" = html_decode(P.fields["offender_job"]),
		"type" = P.fields["type"],
		"charges" = P.fields["charges"],
		"brig_minutes" = P.fields["brig_minutes"],
		"fine_amount" = P.fields["fine_amount"],
		"fine_paid" = !!P.fine_paid,
		"fine_payment_status" = P.fine_payment_status,
		"notes" = P.fields["notes"],
		"criminal_status" = P.fields["criminal_status"],
		"authorized_by" = P.fields["authorized_by"],
		"issued" = P.fields["issued"],
		"status" = P.status,
		"linked_case_uid" = P.linked_case_uid,
		"linked_case_code" = linked_case ? linked_case.case_code : null,
		"version" = P.version,
	)

/datum/nano_module/program/secmate/proc/build_person_detail(datum/computer_file/report/crew_record/CR)
	if(!istype(CR) || QDELETED(CR))
		return null
	var/pname = html_decode(CR.get_name())
	var/list/related_cases = list()
	for(var/datum/computer_file/data/security_case/C as anything in GLOB.all_security_cases)
		for(var/datum/secmate_participant/Part as anything in C.participants)
			if((Part.crew_record_uid && Part.crew_record_uid == CR.uid) || (!Part.crew_record_uid && html_decode(Part.name) == pname))
				related_cases += list(list("uid" = C.uid, "case_code" = C.case_code, "title" = C.title, "role" = Part.role, "status" = C.status))
				break
	var/list/related_warrants = list()
	for(var/datum/computer_file/data/warrant/W as anything in GLOB.all_warrants)
		if(html_decode(W.fields["namewarrant"]) == pname)
			related_warrants += list(list("uid" = W.uid, "arrestsearch" = W.fields["arrestsearch"], "charges" = W.fields["charges"], "auth" = W.fields["auth"], "archived" = !!W.archived))
	var/list/related_punishments = list()
	for(var/datum/computer_file/data/punishment/P as anything in GLOB.all_punishments)
		if(html_decode(P.fields["offender_name"]) == pname)
			related_punishments += list(list("uid" = P.uid, "type" = P.fields["type"], "charges" = P.fields["charges"], "status" = P.status, "issued" = P.fields["issued"]))
	var/list/active_timers = list()
	for(var/obj/machinery/door_timer/DT as anything in SSmachines.get_machinery_of_type(/obj/machinery/door_timer))
		if(DT.timing && DT.linked_punishment && !QDELETED(DT.linked_punishment) && html_decode(DT.linked_punishment.fields["offender_name"]) == pname)
			active_timers += list(list("cell" = DT.id, "timeleft" = DT.timeleft()))

	return list(
		"uid" = CR.uid,
		"name" = pname,
		"job" = html_decode(CR.get_job()),
		"criminal_status" = CR.get_criminalStatus(),
		"sec_record" = CR.get_secRecord(),
		"photo_front" = isicon(CR.photo_front) ? tgui_single_frame_icon_base64(CR.photo_front, "secmate_front_[CR.uid]") : null,
		"cases" = related_cases,
		"warrants" = related_warrants,
		"punishments" = related_punishments,
		"active_timers" = active_timers,
	)

/datum/nano_module/program/secmate/proc/build_brig_timers_summary()
	var/list/out = list()
	for(var/obj/machinery/door_timer/DT as anything in SSmachines.get_machinery_of_type(/obj/machinery/door_timer))
		if(!DT.timing)
			continue
		var/offender = (DT.linked_punishment && !QDELETED(DT.linked_punishment)) ? html_decode(DT.linked_punishment.fields["offender_name"]) : "Unlinked"
		out += list(list(
			"cell" = DT.id,
			"timeleft" = DT.timeleft(),
			"offender" = offender,
		))
	return out

/datum/nano_module/program/secmate/proc/build_force_auth_data(atom/movable/AM)
	if(!istype(AM))
		return list("registered_guns" = list(), "unregistered_guns" = list())
	var/list/zlevels = GetConnectedZlevels(AM.z)
	var/list/reg = list()
	var/list/unreg = list()
	for(var/obj/item/gun/G as anything in GLOB.secure_weapons)
		if(QDELETED(G))
			continue
		var/out_of_range = FALSE
		var/area_name = "OUT OF RANGE"
		var/turf/T = get_turf(G)
		if(!T || !(T.z in zlevels))
			out_of_range = TRUE
		else
			var/area/A = get_area(T)
			area_name = A ? secmate_sanitize_text(html_decode(A.name), SECMATE_MAX_NAME_LEN) : "Unknown"
		var/list/modes = list()
		for(var/i in 1 to length(G.firemodes))
			var/datum/firemode/FM = G.firemodes[i]
			var/auth_state = (i <= length(G.authorized_modes)) ? G.authorized_modes[i] : UNAUTHORIZED
			modes += list(list(
				"index" = i,
				"mode_name" = FM ? FM.name : "Mode #[i]",
				"authorized" = auth_state == AUTHORIZED,
				"always_authorized" = auth_state == ALWAYS_AUTHORIZED,
			))
		var/list/entry = list(
			"name" = "[G]",
			"ref" = "\ref[G]",
			"owner" = G.registered_owner,
			"modes" = modes,
			"area" = area_name,
			"out_of_range" = out_of_range,
		)
		if(!isnull(G.registered_owner))
			reg += list(entry)
		else
			unreg += list(entry)
	return list("registered_guns" = reg, "unregistered_guns" = unreg)

/datum/nano_module/program/secmate/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE

	var/mob/user = ui.user
	var/obj/host_obj = nano_host()

	switch(action)
		if("clear_feedback")
			feedback_message = null
			return TRUE
		if("set_tab")
			var/tab = params["tab"]
			var/static/list/valid_tabs = list("overview", "cases", "warrants", "punishments", "personnel", "force_auth", "archive")
			if(!(tab in valid_tabs))
				return TRUE
			if(tab == "force_auth" && !secmate_can_manage_force_auth(user, host_obj))
				set_feedback(list("ok" = FALSE, "message" = "Access denied: Armory access on a console/laptop required."))
				return TRUE
			active_tab = tab
			return TRUE
		if("select_case")
			selected_case_uid = text2num(params["uid"]) || 0
			if(params["switch_tab"])
				active_tab = "cases"
			return TRUE
		if("select_warrant")
			selected_warrant_uid = text2num(params["uid"]) || 0
			if(params["switch_tab"])
				active_tab = "warrants"
			return TRUE
		if("select_punishment")
			selected_punishment_uid = text2num(params["uid"]) || 0
			if(params["switch_tab"])
				active_tab = "punishments"
			return TRUE
		if("select_person")
			selected_person_uid = text2num(params["uid"]) || 0
			if(params["switch_tab"])
				active_tab = "personnel"
			return TRUE
		if("create_case")
			var/datum/computer_file/data/security_case/C = secmate_create_case(user, params["title"], params["summary"], params["alleged_violations"], params["lead_officer"], params["notes"], host_obj)
			if(C)
				selected_case_uid = C.uid
				set_feedback(list("ok" = TRUE, "message" = "Case [C.case_code] created."))
			else
				set_feedback(list("ok" = FALSE, "message" = "Failed to create case: check security access and title."))
			return TRUE
		if("update_case")
			var/datum/computer_file/data/security_case/C = secmate_find_case_by_uid(text2num(params["uid"]))
			set_feedback(secmate_update_case(user, C, params, text2num(params["version"]), host_obj))
			return TRUE
		if("set_case_status")
			var/datum/computer_file/data/security_case/C = secmate_find_case_by_uid(text2num(params["uid"]))
			set_feedback(secmate_set_case_status(user, C, params["status"], text2num(params["version"]), host_obj))
			return TRUE
		if("add_case_participant")
			var/datum/computer_file/data/security_case/C = secmate_find_case_by_uid(text2num(params["case_uid"]))
			set_feedback(secmate_add_case_participant(user, C, text2num(params["crew_record_uid"]), params["custom_name"], params["custom_job"], params["role"], params["notes"], host_obj))
			return TRUE
		if("remove_case_participant")
			var/datum/computer_file/data/security_case/C = secmate_find_case_by_uid(text2num(params["case_uid"]))
			set_feedback(secmate_remove_case_participant(user, C, text2num(params["participant_uid"]), host_obj))
			return TRUE
		if("add_case_material")
			var/datum/computer_file/data/security_case/C = secmate_find_case_by_uid(text2num(params["case_uid"]))
			set_feedback(secmate_add_case_material(user, C, params["material_type"], params["title"], params["content"], host_obj))
			return TRUE
		if("remove_case_material")
			var/datum/computer_file/data/security_case/C = secmate_find_case_by_uid(text2num(params["case_uid"]))
			set_feedback(secmate_remove_case_material(user, C, text2num(params["material_uid"]), host_obj))
			return TRUE
		if("delete_case")
			var/datum/computer_file/data/security_case/C = secmate_find_case_by_uid(text2num(params["uid"]))
			var/list/res = secmate_delete_case(user, C, host_obj)
			if(res["ok"])
				selected_case_uid = 0
			set_feedback(res)
			return TRUE
		if("link_warrant_to_case")
			var/datum/computer_file/data/security_case/C = secmate_find_case_by_uid(text2num(params["case_uid"]))
			var/datum/computer_file/data/warrant/W = secmate_find_warrant_by_uid(text2num(params["warrant_uid"]))
			set_feedback(secmate_link_warrant_to_case(user, C, W, host_obj))
			return TRUE
		if("unlink_warrant_from_case")
			var/datum/computer_file/data/security_case/C = secmate_find_case_by_uid(text2num(params["case_uid"]))
			set_feedback(secmate_unlink_warrant_from_case(user, C, text2num(params["warrant_uid"]), host_obj))
			return TRUE
		if("link_punishment_to_case")
			var/datum/computer_file/data/security_case/C = secmate_find_case_by_uid(text2num(params["case_uid"]))
			var/datum/computer_file/data/punishment/P = secmate_find_punishment_by_uid(text2num(params["punishment_uid"]))
			set_feedback(secmate_link_punishment_to_case(user, C, P, host_obj))
			return TRUE
		if("unlink_punishment_from_case")
			var/datum/computer_file/data/security_case/C = secmate_find_case_by_uid(text2num(params["case_uid"]))
			set_feedback(secmate_unlink_punishment_from_case(user, C, text2num(params["punishment_uid"]), host_obj))
			return TRUE
		if("save_warrant")
			var/datum/computer_file/data/warrant/W = secmate_find_warrant_by_uid(text2num(params["uid"]))
			var/list/res = secmate_save_warrant(user, W, params, text2num(params["version"]), host_obj, host_obj)
			if(res["ok"] && istype(res["warrant"], /datum/computer_file/data/warrant))
				var/datum/computer_file/data/warrant/saved_w = res["warrant"]
				selected_warrant_uid = saved_w.uid
			set_feedback(res)
			return TRUE
		if("authorize_warrant")
			var/datum/computer_file/data/warrant/W = secmate_find_warrant_by_uid(text2num(params["uid"]))
			set_feedback(secmate_authorize_warrant(user, W, host_obj, host_obj))
			return TRUE
		if("grant_warrant_access")
			var/datum/computer_file/data/warrant/W = secmate_find_warrant_by_uid(text2num(params["uid"]))
			set_feedback(secmate_grant_warrant_access(user, W, host_obj))
			return TRUE
		if("archive_warrant")
			var/datum/computer_file/data/warrant/W = secmate_find_warrant_by_uid(text2num(params["uid"]))
			set_feedback(secmate_archive_warrant(user, W, !!params["archived"], host_obj))
			return TRUE
		if("delete_warrant")
			var/datum/computer_file/data/warrant/W = secmate_find_warrant_by_uid(text2num(params["uid"]))
			var/list/res = secmate_delete_warrant(user, W, host_obj)
			if(res["ok"])
				selected_warrant_uid = 0
			set_feedback(res)
			return TRUE
		if("print_warrant")
			if(!program?.computer?.has_component(PART_PRINTER))
				set_feedback(list("ok" = FALSE, "message" = "Hardware Error: Printer not found."))
				return TRUE
			var/datum/computer_file/data/warrant/W = secmate_find_warrant_by_uid(text2num(params["uid"]))
			if(!W)
				set_feedback(list("ok" = FALSE, "message" = "Warrant not found."))
				return TRUE
			var/obj/item/stock_parts/computer/nano_printer/printer = program.computer.get_component(PART_PRINTER)
			printer?.print_text(secmate_warrant_to_text(W), "[capitalize(W.fields["arrestsearch"])] Warrant - [W.fields["namewarrant"]]", /obj/item/paper/secmate_warrant)
			set_feedback(list("ok" = TRUE, "message" = "Warrant sent to printer."))
			return TRUE
		if("save_punishment")
			var/datum/computer_file/data/punishment/P = secmate_find_punishment_by_uid(text2num(params["uid"]))
			var/list/res = secmate_save_punishment(user, P, params, text2num(params["version"]), host_obj, host_obj)
			if(res["ok"] && istype(res["punishment"], /datum/computer_file/data/punishment))
				var/datum/computer_file/data/punishment/saved_p = res["punishment"]
				selected_punishment_uid = saved_p.uid
			set_feedback(res)
			return TRUE
		if("authorize_punishment")
			var/datum/computer_file/data/punishment/P = secmate_find_punishment_by_uid(text2num(params["uid"]))
			set_feedback(secmate_authorize_punishment(user, P, host_obj))
			return TRUE
		if("collect_fine")
			if(!secmate_can_edit_security(user, host_obj))
				set_feedback(list("ok" = FALSE, "message" = "Authentication error: security access required."))
				return TRUE
			var/datum/computer_file/data/punishment/P = secmate_find_punishment_by_uid(text2num(params["uid"]))
			set_feedback(secmate_collect_fine(user, P))
			return TRUE
		if("set_punishment_status")
			var/datum/computer_file/data/punishment/P = secmate_find_punishment_by_uid(text2num(params["uid"]))
			set_feedback(secmate_set_punishment_status(user, P, params["status"], host_obj))
			return TRUE
		if("sync_criminal_status")
			var/datum/computer_file/data/punishment/P = secmate_find_punishment_by_uid(text2num(params["uid"]))
			if(P)
				set_feedback(secmate_sync_criminal_status(user, html_decode(P.fields["offender_name"]), P.fields["criminal_status"], host_obj))
			else
				var/datum/computer_file/report/crew_record/CR = secmate_find_crew_record_by_uid(text2num(params["crew_record_uid"]))
				if(CR)
					set_feedback(secmate_sync_criminal_status(user, html_decode(CR.get_name()), params["criminal_status"], host_obj))
				else
					set_feedback(list("ok" = FALSE, "message" = "Target record not found."))
			return TRUE
		if("delete_punishment")
			var/datum/computer_file/data/punishment/P = secmate_find_punishment_by_uid(text2num(params["uid"]))
			var/list/res = secmate_delete_punishment(user, P, host_obj)
			if(res["ok"])
				selected_punishment_uid = 0
			set_feedback(res)
			return TRUE
		if("print_punishment")
			if(!program?.computer?.has_component(PART_PRINTER))
				set_feedback(list("ok" = FALSE, "message" = "Hardware Error: Printer not found."))
				return TRUE
			var/datum/computer_file/data/punishment/P = secmate_find_punishment_by_uid(text2num(params["uid"]))
			if(!P)
				set_feedback(list("ok" = FALSE, "message" = "Punishment record not found."))
				return TRUE
			program.computer.print_paper(secmate_punishment_to_text(P), "Notice of Punishment - [P.fields["offender_name"]]")
			set_feedback(list("ok" = TRUE, "message" = "Notice of Punishment sent to printer."))
			return TRUE
		if("authorize_weapon")
			set_feedback(secmate_authorize_weapon(user, host_obj, params["gun"], text2num(params["mode"]), text2num(params["authorize"])))
			return TRUE

	return FALSE
