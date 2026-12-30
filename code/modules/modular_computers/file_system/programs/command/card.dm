/datum/computer_file/program/card_mod
	filename = "cardmod"
	filedesc = "ID Card Modification Program"
	nanomodule_path = /datum/nano_module/program/card_mod
	program_icon_state = "id"
	program_key_state = "id_key"
	program_menu_icon = "key"
	extended_desc = "Program for programming crew ID cards."
	requires_ntnet = FALSE
	size = 8
	category = PROG_COMMAND

/datum/nano_module/program/card_mod
	name = "ID card modification program"
	var/mod_mode = 1
	var/is_centcom = 0
	var/show_assignments = 0
	var/selected_branch = null // Track currently selected branch for rank selection

/datum/nano_module/program/card_mod/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/card_mod/proc/format_jobs(list/jobs)
	var/obj/item/card/id/id_card = program.computer.get_inserted_id()
	var/list/formatted = list()
	for(var/job in jobs)
		formatted.Add(list(list(
			"display_name" = replacetext(job, " ", "&nbsp"),
			"target_rank" = id_card && id_card.assignment ? id_card.assignment : "Unassigned",
			"job" = job)))
	return formatted

/datum/nano_module/program/card_mod/proc/format_military_branches()
	var/list/branches = list()
	branches |= "Unset"
	for(var/B in GLOB.mil_branches.branches)
		var/datum/mil_branch/BR = GLOB.mil_branches.branches[B]
		branches |= BR.name
	var/list/formatted = list()
	for(var/branch in branches)
		formatted.Add(list(list(
			"display_name" = html_encode(branch),
			"branch" = branch)))
	return formatted

/datum/nano_module/program/card_mod/proc/format_military_ranks(branch_name)
	var/list/ranks = list()
	ranks |= "Unset"
	var/datum/mil_branch/branch = GLOB.mil_branches.get_branch(branch_name)
	if(branch)
		for(var/rank in branch.ranks)
			var/datum/mil_rank/RA = branch.ranks[rank]
			ranks |= RA.name
	var/list/formatted = list()
	for(var/rank in ranks)
		formatted.Add(list(list(
			"display_name" = html_encode(rank),
			"rank" = rank)))
	return formatted

/datum/nano_module/program/card_mod/proc/get_accesses(is_centcom = 0)
	return null


/datum/computer_file/program/card_mod/Topic(href, href_list)
	if(..())
		return 1

	var/mob/user = usr
	var/obj/item/card/id/user_id_card = user?.GetIdCard()
	var/obj/item/card/id/id_card = computer?.get_inserted_id()
	var/datum/nano_module/program/card_mod/module = NM

	if (!user_id_card || !id_card || !module)
		return

	switch(href_list["action"])
		if("switchm")
			if(href_list["target"] == "mod")
				module.mod_mode = 1
			else if (href_list["target"] == "manifest")
				module.mod_mode = 0
		if("togglea")
			if(module.show_assignments)
				module.show_assignments = 0
			else
				module.show_assignments = 1
		if("print")
			if(!authorized(user_id_card))
				to_chat(usr, SPAN_WARNING("Access denied."))
				return
			if(computer.has_component(PART_PRINTER)) //This option should never be called if there is no printer
				if(module.mod_mode)
					if(can_run(user, 1))
						var/contents = {"<h4>Access Report</h4>
									<u>Prepared By:</u> [user_id_card.registered_name ? user_id_card.registered_name : "Unknown"]<br>
									<u>For:</u> [id_card.registered_name ? id_card.registered_name : "Unregistered"]<br>
									<hr>
									<u>Assignment:</u> [id_card.assignment]<br>
									<u>Branch:</u> [id_card.military_branch ? id_card.military_branch.name : "Unset"]<br>
									<u>Rank:</u> [id_card.military_rank ? id_card.military_rank.name : "Unset"]<br>
									<u>Account Number:</u> #[id_card.associated_account_number]<br>
									<u>Email account:</u> [id_card.associated_email_login["login"]]
									<u>Email password:</u> [stars(id_card.associated_email_login["password"], 0)]
									<u>Blood Type:</u> [id_card.blood_type]<br><br>
									<u>Access:</u><br>
								"}

						var/known_access_rights = get_access_ids(ACCESS_TYPE_STATION|ACCESS_TYPE_CENTCOM)
						for(var/A in id_card.access)
							if(A in known_access_rights)
								contents += "  [get_access_desc(A)]"

						if(!computer.print_paper(contents,"access report"))
							to_chat(usr, SPAN_NOTICE("Hardware error: Printer was unable to print the file. It may be out of paper."))
							return
					else
						var/contents = {"<h4>Crew Manifest</h4>
										<br>
										[html_crew_manifest()]
										"}
						if(!computer.print_paper(contents, "crew manifest ([stationtime2text()])"))
							to_chat(usr, SPAN_NOTICE("Hardware error: Printer was unable to print the file. It may be out of paper."))
							return
		if("eject")
			var/obj/item/stock_parts/computer/card_slot/card_slot = computer.get_component(PART_CARD)
			if(computer.get_inserted_id())
				card_slot.eject_id(user)
			else
				card_slot.insert_id(user.get_active_hand(), user)
		if("terminate")
			if(!authorized(user_id_card))
				to_chat(usr, SPAN_WARNING("Access denied."))
				return
			if(computer && can_run(user, 1))
				id_card.assignment = "Terminated"
				id_card.military_branch = null
				id_card.military_rank = null
				remove_nt_access(id_card)
				callHook("terminate_employee", list(id_card))
		if("edit")
			if(!authorized(user_id_card))
				to_chat(usr, SPAN_WARNING("Access denied."))
				return
			if(computer && can_run(user, 1))
				if(href_list["name"])
					var/temp_name = sanitizeName(input("Enter name.", "Name", id_card.registered_name),allow_numbers=TRUE)
					if(temp_name)
						id_card.registered_name = temp_name
						id_card.formal_name_suffix = initial(id_card.formal_name_suffix)
						id_card.formal_name_prefix = initial(id_card.formal_name_prefix)
					else
						computer.show_error(usr, "Invalid name entered!")
				else if(href_list["account"])
					var/account_num = text2num(input("Enter account number.", "Account", id_card.associated_account_number))
					id_card.associated_account_number = account_num
				else if(href_list["elogin"])
					var/email_login = input("Enter email login.", "Email login", id_card.associated_email_login["login"])
					id_card.associated_email_login["login"] = email_login
				else if(href_list["epswd"])
					var/email_password = input("Enter email password.", "Email password")
					id_card.associated_email_login["password"] = email_password
		if("assign")
			if(!authorized(user_id_card))
				to_chat(usr, SPAN_WARNING("Access denied."))
				return
			if(computer && can_run(user, 1) && id_card)
				var/t1 = href_list["assign_target"]
				if(t1 == "Custom")
					var/temp_t = sanitize(input("Enter a custom job assignment.","Assignment", id_card.assignment), 45)
					//let custom jobs function as an impromptu alt title, mainly for sechuds
					if(temp_t)
						id_card.assignment = temp_t
				else
					var/list/access = list()
					if(module.is_centcom)
						access = get_centcom_access(t1)
					else
						var/datum/job/jobdatum = SSjobs.get_by_title(t1)
						if(!jobdatum)
							to_chat(usr, SPAN_WARNING("No log exists for this job: [t1]"))
							return

						access = jobdatum.get_access()

					remove_nt_access(id_card)
					apply_access(id_card, access)
					id_card.assignment = t1
					id_card.rank = t1

				callHook("reassign_employee", list(id_card))
		if("set_military_branch")
			if(!authorized(user_id_card))
				to_chat(usr, SPAN_WARNING("Access denied."))
				return
			if(computer && can_run(user, 1) && id_card)
				var/new_branch = href_list["branch_target"]
				if(new_branch == "Unset")
					id_card.military_branch = null
					id_card.military_rank = null
					module.selected_branch = null
				else
					var/datum/mil_branch/branch = GLOB.mil_branches.get_branch(new_branch)
					if(branch)
						id_card.military_branch = branch
						id_card.military_rank = null // Reset rank when changing branch
						module.selected_branch = new_branch
					else
						to_chat(usr, SPAN_WARNING("Invalid military branch: [new_branch]"))
						return
				callHook("update_military_branch", list(id_card))
		if("set_military_rank")
			if(!authorized(user_id_card))
				to_chat(usr, SPAN_WARNING("Access denied."))
				return
			if(computer && can_run(user, 1) && id_card && id_card.military_branch)
				var/new_rank = href_list["rank_target"]
				if(new_rank == "Unset")
					id_card.military_rank = null
				else
					var/datum/mil_branch/branch = id_card.military_branch
					var/datum/mil_rank/rank_datum = null
					for(var/rank in branch.ranks)
						var/datum/mil_rank/RA = branch.ranks[rank]
						if(RA.name == new_rank)
							rank_datum = RA
							break
					if(rank_datum)
						id_card.military_rank = rank_datum
					else
						to_chat(usr, SPAN_WARNING("Invalid military rank: [new_rank]"))
						return
				callHook("update_military_rank", list(id_card))
		if("access")
			if(href_list["allowed"] && computer && can_run(user, 1) && id_card)
				var/access_type = href_list["access_target"]
				var/access_allowed = text2num(href_list["allowed"])
				if(access_type in get_access_ids(ACCESS_TYPE_STATION|ACCESS_TYPE_CENTCOM))
					for(var/access in user_id_card.access)
						var/region_type = get_access_region_by_id(access_type)
						if(access in GLOB.using_map.access_modify_region[region_type])
							id_card.access -= access_type
							if(!access_allowed)
								id_card.access += access_type
							break
	if(id_card)
		id_card.SetName("[id_card.registered_name]'s ID Card ([id_card.assignment])")

	SSnano.update_uis(NM)
	return 1

/datum/computer_file/program/card_mod/proc/remove_nt_access(obj/item/card/id/id_card)
	id_card.access -= get_access_ids(ACCESS_TYPE_STATION|ACCESS_TYPE_CENTCOM)

/datum/computer_file/program/card_mod/proc/apply_access(obj/item/card/id/id_card, list/accesses)
	id_card.access |= accesses

/datum/computer_file/program/card_mod/proc/authorized(obj/item/card/id/id_card)
	return id_card && (access_change_ids in id_card.access)

/datum/nano_module/program/card_mod/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosCardMod", name)
		ui.open()

/datum/nano_module/program/card_mod/tgui_static_data(mob/user)
	var/list/data = list()
	data["station_name"] = station_name()
	data["centcom_access"] = !!is_centcom
	data["has_ranks"] = !!(GLOB.using_map.flags & MAP_HAS_RANK)
	data["job_departments"] = build_job_departments()
	data["military_branches"] = build_military_branches()
	data["access_regions"] = build_access_regions()
	return data

/datum/nano_module/program/card_mod/proc/build_job_departments()
	var/list/departments = list(
		list("id" = "command", "name" = "Command", "color" = "purple", "jobs" = SSjobs.titles_by_department(COM)),
		list("id" = "support", "name" = "Support", "color" = "purple", "jobs" = SSjobs.titles_by_department(SPT)),
		list("id" = "engineering", "name" = "Engineering", "color" = "orange", "jobs" = SSjobs.titles_by_department(ENG)),
		list("id" = "medical", "name" = "Medical", "color" = "green", "jobs" = SSjobs.titles_by_department(MED)),
		list("id" = "science", "name" = "Science", "color" = "pink", "jobs" = SSjobs.titles_by_department(SCI)),
		list("id" = "security", "name" = "Security", "color" = "red", "jobs" = SSjobs.titles_by_department(SEC)),
		list("id" = "supply", "name" = "Supply", "color" = "brown", "jobs" = SSjobs.titles_by_department(SUP)),
		list("id" = "exploration", "name" = "Exploration", "color" = "teal", "jobs" = SSjobs.titles_by_department(EXP)),
		list("id" = "service", "name" = "Service", "color" = "olive", "jobs" = SSjobs.titles_by_department(SRV)),
		list("id" = "civilian", "name" = "Civilian", "color" = "grey", "jobs" = SSjobs.titles_by_department(CIV)),
	)
	if(is_centcom)
		departments += list(list("id" = "centcom", "name" = "CentCom", "color" = "red", "jobs" = get_all_centcom_jobs()))
	return departments

/datum/nano_module/program/card_mod/proc/build_military_branches()
	var/list/branches = list("Unset")
	for(var/branch_key in GLOB.mil_branches.branches)
		var/datum/mil_branch/BR = GLOB.mil_branches.branches[branch_key]
		if(BR)
			branches |= BR.name
	return branches

/datum/nano_module/program/card_mod/proc/build_military_ranks_list(branch_name)
	var/list/ranks = list("Unset")
	var/datum/mil_branch/branch = GLOB.mil_branches.get_branch(branch_name)
	if(branch)
		for(var/rank_key in branch.ranks)
			var/datum/mil_rank/RA = branch.ranks[rank_key]
			if(RA)
				ranks |= RA.name
	return ranks

/datum/nano_module/program/card_mod/proc/build_access_regions()
	var/list/regions = list()
	if(is_centcom)
		var/list/centcom_entries = list()
		for(var/access_id in get_all_centcom_access())
			var/desc = get_centcom_access_desc(access_id)
			if(desc)
				centcom_entries += list(list(
					"desc" = html_decode(desc),
					"ref" = access_id,
				))
		if(length(centcom_entries))
			regions += list(list(
				"name" = "Central Command",
				"regid" = ACCESS_REGION_NONE,
				"accesses" = centcom_entries,
			))
		return regions

	for(var/i in ACCESS_REGION_MIN to ACCESS_REGION_MAX)
		var/list/entries = list()
		for(var/access_id in get_region_accesses(i))
			var/desc = get_access_desc(access_id)
			if(desc)
				entries += list(list(
					"desc" = html_decode(desc),
					"ref" = access_id,
				))
		if(length(entries))
			regions += list(list(
				"name" = get_region_accesses_name(i),
				"regid" = i,
				"accesses" = entries,
			))
	return regions

/datum/nano_module/program/card_mod/proc/can_modify_access(obj/item/card/id/user_id_card, access_id)
	if(!istype(user_id_card) || !istext(access_id))
		return FALSE
	var/datum/computer_file/program/card_mod/prog = program
	if(!istype(prog))
		return FALSE
	if(is_centcom && (access_id in get_access_ids(ACCESS_TYPE_CENTCOM)))
		return prog.authorized(user_id_card) || (access_cent_captain in user_id_card.access)
	if(!(access_id in get_access_ids(ACCESS_TYPE_STATION)))
		return FALSE
	var/region_type = get_access_region_by_id(access_id)
	var/list/allowed_modifiers = GLOB.using_map.access_modify_region[region_type]
	if(!islist(allowed_modifiers))
		return FALSE
	return length(user_id_card.access & allowed_modifiers) > 0

/datum/nano_module/program/card_mod/proc/build_grantable_accesses(obj/item/card/id/user_id_card)
	var/list/grantable = list()
	if(!istype(user_id_card))
		return grantable
	var/list/pool = is_centcom ? get_all_centcom_access() : get_all_station_access()
	for(var/access_id in pool)
		if(can_modify_access(user_id_card, access_id))
			grantable += access_id
	return grantable

/datum/nano_module/program/card_mod/proc/update_card_name(obj/item/card/id/id_card)
	if(!istype(id_card))
		return
	id_card.SetName("[id_card.registered_name]'s ID Card ([id_card.assignment])")

/datum/nano_module/program/card_mod/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/datum/computer_file/program/card_mod/prog = program
	if(!istype(prog) || !prog.computer)
		return data

	var/obj/item/stock_parts/computer/card_slot/card_slot = prog.computer.get_component(PART_CARD)
	var/have_id_slot = !!card_slot
	var/have_printer = !!prog.computer.has_component(PART_PRINTER)
	if(!have_id_slot || !have_printer)
		mod_mode = 0

	var/obj/item/card/id/user_id_card = user?.GetIdCard()
	data["have_id_slot"] = have_id_slot
	data["have_printer"] = have_printer
	data["authenticated"] = !!prog.can_run(user)
	data["authorized"] = !!prog.authorized(user_id_card)
	data["mmode"] = mod_mode
	data["assignments"] = !!show_assignments

	var/obj/item/card/id/id_card = card_slot?.stored_card
	data["has_id"] = !!id_card
	selected_branch = id_card?.military_branch?.name
	if(id_card)
		data["id_name"] = html_decode(id_card.name)
		data["id_owner"] = id_card.registered_name ? html_decode(id_card.registered_name) : "-----"
		data["id_rank"] = id_card.assignment ? html_decode(id_card.assignment) : "Unassigned"
		data["id_account_number"] = id_card.associated_account_number
		data["id_email_login"] = id_card.associated_email_login?["login"] || ""
		data["id_email_password"] = id_card.associated_email_login?["password"] ? stars(id_card.associated_email_login["password"], 0) : ""
		data["id_military_branch"] = id_card.military_branch ? id_card.military_branch.name : "Unset"
		data["id_military_rank"] = id_card.military_rank ? id_card.military_rank.name : "Unset"
		data["id_accesses"] = islist(id_card.access) ? id_card.access.Copy() : list()
	else
		data["id_name"] = "-----"
		data["id_owner"] = "-----"
		data["id_rank"] = "Unassigned"
		data["id_account_number"] = null
		data["id_email_login"] = ""
		data["id_email_password"] = ""
		data["id_military_branch"] = "Unset"
		data["id_military_rank"] = "Unset"
		data["id_accesses"] = list()

	data["military_ranks"] = selected_branch ? build_military_ranks_list(selected_branch) : list()
	data["grantable_accesses"] = build_grantable_accesses(user_id_card)
	data["manifest_departments"] = mod_mode ? null : tgui_build_manifest_departments()
	return data

/datum/nano_module/program/card_mod/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/datum/computer_file/program/card_mod/prog = program
	var/mob/user = ui?.user
	if(!istype(prog) || !prog.computer || !user)
		return FALSE

	var/obj/item/stock_parts/computer/card_slot/card_slot = prog.computer.get_component(PART_CARD)
	var/have_id_slot = !!card_slot
	var/have_printer = !!prog.computer.has_component(PART_PRINTER)
	var/obj/item/card/id/user_id_card = user.GetIdCard()
	var/obj/item/card/id/id_card = card_slot?.stored_card

	switch(action)
		if("switchm")
			if(params["target"] == "mod" && have_id_slot && have_printer)
				mod_mode = 1
				return TRUE
			if(params["target"] == "manifest")
				mod_mode = 0
				return TRUE
			return FALSE

		if("togglea")
			show_assignments = !show_assignments
			return TRUE

		if("eject")
			if(!card_slot)
				return FALSE
			if(id_card)
				card_slot.eject_id(user)
			else
				card_slot.insert_id(user.get_active_hand(), user)
			return TRUE

		if("print")
			if(!have_printer || !prog.can_run(user))
				return FALSE
			if(mod_mode)
				if(!prog.authorized(user_id_card) || !id_card)
					to_chat(user, SPAN_WARNING("Access denied."))
					return FALSE
				print_access_report(user, user_id_card, id_card)
				return TRUE
			var/manifest_contents = {"<h4>Crew Manifest</h4><br>[html_crew_manifest()]"}
			if(!prog.computer.print_paper(manifest_contents, "crew manifest ([stationtime2text()])"))
				to_chat(user, SPAN_NOTICE("Hardware error: Printer was unable to print the file. It may be out of paper."))
			return TRUE

		if("terminate")
			if(!prog.authorized(user_id_card) || !id_card || !prog.can_run(user, 1))
				to_chat(user, SPAN_WARNING("Access denied."))
				return FALSE
			id_card.assignment = "Terminated"
			id_card.military_branch = null
			id_card.military_rank = null
			prog.remove_nt_access(id_card)
			callHook("terminate_employee", list(id_card))
			update_card_name(id_card)
			return TRUE

		if("edit")
			if(!prog.authorized(user_id_card) || !id_card || !prog.can_run(user, 1))
				to_chat(user, SPAN_WARNING("Access denied."))
				return FALSE
			return handle_edit_action(user, id_card, params)

		if("assign")
			if(!prog.authorized(user_id_card) || !id_card || !prog.can_run(user, 1))
				to_chat(user, SPAN_WARNING("Access denied."))
				return FALSE
			return handle_assign_action(user, id_card, params)

		if("set_military_branch")
			if(!prog.authorized(user_id_card) || !id_card || !prog.can_run(user, 1))
				to_chat(user, SPAN_WARNING("Access denied."))
				return FALSE
			var/new_branch = params["branch_target"]
			if(!istext(new_branch))
				return FALSE
			if(new_branch == "Unset")
				id_card.military_branch = null
				id_card.military_rank = null
				selected_branch = null
			else
				var/datum/mil_branch/branch = GLOB.mil_branches.get_branch(new_branch)
				if(!branch)
					to_chat(user, SPAN_WARNING("Invalid military branch: [new_branch]"))
					return FALSE
				id_card.military_branch = branch
				id_card.military_rank = null
				selected_branch = new_branch
			callHook("update_military_branch", list(id_card))
			update_card_name(id_card)
			return TRUE

		if("set_military_rank")
			if(!prog.authorized(user_id_card) || !id_card || !id_card.military_branch || !prog.can_run(user, 1))
				to_chat(user, SPAN_WARNING("Access denied."))
				return FALSE
			var/new_rank = params["rank_target"]
			if(!istext(new_rank))
				return FALSE
			if(new_rank == "Unset")
				id_card.military_rank = null
			else
				var/datum/mil_branch/branch = id_card.military_branch
				var/datum/mil_rank/rank_datum = null
				for(var/rank_key in branch.ranks)
					var/datum/mil_rank/RA = branch.ranks[rank_key]
					if(RA?.name == new_rank)
						rank_datum = RA
						break
				if(!rank_datum)
					to_chat(user, SPAN_WARNING("Invalid military rank: [new_rank]"))
					return FALSE
				id_card.military_rank = rank_datum
			callHook("update_military_rank", list(id_card))
			update_card_name(id_card)
			return TRUE

		if("access")
			if(!user_id_card || !id_card || !prog.can_run(user, 1))
				return FALSE
			var/access_type = params["access_target"]
			if(!can_modify_access(user_id_card, access_type))
				return FALSE
			if(access_type in id_card.access)
				id_card.access -= access_type
			else
				id_card.access |= access_type
			return TRUE

		if("grant_region", "deny_region")
			if(!user_id_card || !id_card || !prog.can_run(user, 1))
				return FALSE
			var/reg = params["region"]
			if(istext(reg))
				reg = text2num(reg)
			if(!isnum(reg))
				return FALSE
			var/grant = (action == "grant_region")
			var/list/pool = (is_centcom && reg == ACCESS_REGION_NONE) ? get_all_centcom_access() : ((reg >= ACCESS_REGION_MIN && reg <= ACCESS_REGION_MAX) ? get_region_accesses(reg) : null)
			if(!islist(pool))
				return FALSE
			for(var/access_type in pool)
				if(!can_modify_access(user_id_card, access_type))
					continue
				if(grant)
					id_card.access |= access_type
				else
					id_card.access -= access_type
			return TRUE

		if("grant_all", "deny_all")
			if(!user_id_card || !id_card || !prog.can_run(user, 1))
				return FALSE
			var/grant = (action == "grant_all")
			var/list/pool = is_centcom ? get_all_centcom_access() : get_all_station_access()
			for(var/access_type in pool)
				if(!can_modify_access(user_id_card, access_type))
					continue
				if(grant)
					id_card.access |= access_type
				else
					id_card.access -= access_type
			return TRUE

	return FALSE

/datum/nano_module/program/card_mod/proc/print_access_report(mob/user, obj/item/card/id/user_id_card, obj/item/card/id/id_card)
	var/datum/computer_file/program/card_mod/prog = program
	var/email_login = id_card.associated_email_login?["login"] || ""
	var/email_pass = id_card.associated_email_login?["password"] ? stars(id_card.associated_email_login["password"], 0) : ""
	var/contents = {"<h4>Access Report</h4>
		<u>Prepared By:</u> [user_id_card.registered_name ? user_id_card.registered_name : "Unknown"]<br>
		<u>For:</u> [id_card.registered_name ? id_card.registered_name : "Unregistered"]<br>
		<hr>
		<u>Assignment:</u> [id_card.assignment]<br>
		<u>Branch:</u> [id_card.military_branch ? id_card.military_branch.name : "Unset"]<br>
		<u>Rank:</u> [id_card.military_rank ? id_card.military_rank.name : "Unset"]<br>
		<u>Account Number:</u> #[id_card.associated_account_number]<br>
		<u>Email account:</u> [email_login]<br>
		<u>Email password:</u> [email_pass]<br>
		<u>Blood Type:</u> [id_card.blood_type]<br><br>
		<u>Access:</u><br>
	"}
	var/list/known_access_rights = get_access_ids(ACCESS_TYPE_STATION | ACCESS_TYPE_CENTCOM)
	for(var/A in id_card.access)
		if(A in known_access_rights)
			contents += "  [get_access_desc(A)]"

	if(!prog.computer.print_paper(contents, "access report"))
		to_chat(user, SPAN_NOTICE("Hardware error: Printer was unable to print the file. It may be out of paper."))

/datum/nano_module/program/card_mod/proc/handle_edit_action(mob/user, obj/item/card/id/id_card, list/params)
	var/datum/computer_file/program/card_mod/prog = program
	var/field = params["field"]
	var/raw_val = params["value"]

	switch(field)
		if("name")
			if(!istext(raw_val))
				return FALSE
			var/temp_name = sanitizeName(raw_val, allow_numbers = TRUE)
			if(!temp_name)
				prog.computer.show_error(user, "Invalid name entered!")
				return FALSE
			id_card.registered_name = temp_name
			id_card.formal_name_suffix = initial(id_card.formal_name_suffix)
			id_card.formal_name_prefix = initial(id_card.formal_name_prefix)
			update_card_name(id_card)
			return TRUE

		if("account")
			var/account_num = isnum(raw_val) ? raw_val : (istext(raw_val) ? text2num(raw_val) : null)
			if(isnull(account_num) || isnan(account_num) || isinf(account_num))
				return FALSE
			id_card.associated_account_number = clamp(round(account_num), 0, 999999999)
			return TRUE

		if("elogin")
			if(!istext(raw_val))
				return FALSE
			var/email_login = sanitizeSafe(raw_val, MAX_NAME_LEN, encode = 0)
			if(!islist(id_card.associated_email_login))
				id_card.associated_email_login = list()
			id_card.associated_email_login["login"] = email_login
			return TRUE

		if("epswd")
			if(!istext(raw_val))
				return FALSE
			var/email_password = sanitizeSafe(raw_val, MAX_NAME_LEN, encode = 0)
			if(!islist(id_card.associated_email_login))
				id_card.associated_email_login = list()
			id_card.associated_email_login["password"] = email_password
			return TRUE

	return FALSE

/datum/nano_module/program/card_mod/proc/handle_assign_action(mob/user, obj/item/card/id/id_card, list/params)
	var/datum/computer_file/program/card_mod/prog = program
	var/target_job = params["assign_target"]
	if(!istext(target_job) || !length(target_job))
		return FALSE

	if(target_job == "Custom")
		var/custom_title = params["custom_title"]
		if(!istext(custom_title))
			return FALSE
		var/temp_title = sanitizeSafe(custom_title, 45, encode = 0)
		if(!length(temp_title))
			return FALSE
		id_card.assignment = temp_title
		callHook("reassign_employee", list(id_card))
		update_card_name(id_card)
		return TRUE

	var/list/access = list()
	if(is_centcom)
		access = get_centcom_access(target_job)
	else
		var/datum/job/jobdatum = SSjobs.get_by_title(target_job)
		if(!jobdatum)
			to_chat(user, SPAN_WARNING("No log exists for this job: [target_job]"))
			return FALSE
		access = jobdatum.get_access()

	prog.remove_nt_access(id_card)
	prog.apply_access(id_card, access)
	id_card.assignment = target_job
	id_card.rank = target_job
	callHook("reassign_employee", list(id_card))
	update_card_name(id_card)
	return TRUE
