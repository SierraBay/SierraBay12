/datum/nano_module/program/crew_manifest/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/crew_manifest/tgui_state(mob/user)
	return program ? ..() : GLOB.tgui_self_state

/datum/nano_module/program/crew_manifest/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosCrewManifest", name)
		ui.open()

/datum/nano_module/program/crew_manifest/tgui_static_data(mob/user)
	var/list/data = list()
	data["station_name"] = station_name()
	return data

/datum/nano_module/program/crew_manifest/proc/build_manifest_departments()
	var/list/dept_data = list(
		list("id" = "command", "name" = "Heads of Staff", "flag" = COM, "entries" = list()),
		list("id" = "support", "name" = "Command Support", "flag" = SPT, "entries" = list()),
		list("id" = "science", "name" = "Research", "flag" = SCI, "entries" = list()),
		list("id" = "security", "name" = "Security", "flag" = SEC, "entries" = list()),
		list("id" = "medical", "name" = "Medical", "flag" = MED, "entries" = list()),
		list("id" = "engineering", "name" = "Engineering", "flag" = ENG, "entries" = list()),
		list("id" = "supply", "name" = "Supply", "flag" = SUP, "entries" = list()),
		list("id" = "exploration", "name" = "Exploration", "flag" = EXP, "entries" = list()),
		list("id" = "service", "name" = "Service", "flag" = SRV, "entries" = list()),
		list("id" = "civilian", "name" = "Civilian", "flag" = CIV, "entries" = list()),
		list("id" = "misc", "name" = "Miscellaneous", "flag" = MSC, "entries" = list()),
		list("id" = "silicon", "name" = "Silicon", "flag" = null, "entries" = list()),
	)

	var/list/misc_entries
	var/list/silicon_entries
	for(var/list/department as anything in dept_data)
		if(department["flag"] == MSC)
			misc_entries = department["entries"]
		else if(isnull(department["flag"]))
			silicon_entries = department["entries"]

	var/has_ranks = !!(GLOB.using_map.flags & MAP_HAS_RANK)
	for(var/datum/computer_file/report/crew_record/CR as anything in GLOB.all_crew_records)
		var/crew_name = html_decode(CR.get_formal_name())
		var/crew_rank = html_decode(CR.get_job())
		var/crew_status = CR.get_status()

		var/mil_rank = null
		var/mil_rank_title = null
		var/mil_rank_job_prefix = FALSE
		if(has_ranks)
			var/datum/mil_branch/branch_obj = GLOB.mil_branches.get_branch(CR.get_branch())
			var/datum/mil_rank/rank_obj = GLOB.mil_branches.get_rank(CR.get_branch(), CR.get_rank())
			if(branch_obj && rank_obj)
				mil_rank = rank_obj.name_short
				mil_rank_title = "[rank_obj.name], [branch_obj.name]"
				mil_rank_job_prefix = !!rank_obj.name_short_job_prefix

		var/list/entry = list(
			"name" = crew_name,
			"rank" = crew_rank,
			"status" = crew_status,
			"mil_rank" = mil_rank,
			"mil_rank_title" = mil_rank_title,
			"mil_rank_job_prefix" = mil_rank_job_prefix,
		)

		var/datum/job/job = SSjobs.get_by_title(CR.get_job())
		var/found_place = FALSE
		if(job)
			for(var/list/department as anything in dept_data)
				if(department["flag"] && (job.department_flag & department["flag"]))
					var/list/entries = department["entries"]
					entries += list(entry)
					found_place = TRUE
		if(!found_place)
			misc_entries += list(entry)

	for(var/mob/living/silicon/ai/ai in SSmobs.mob_list)
		silicon_entries += list(list(
			"name" = html_decode(ai.name),
			"rank" = "Artificial Intelligence",
			"status" = "",
			"mil_rank" = null,
			"mil_rank_title" = null,
			"mil_rank_job_prefix" = FALSE,
		))

	for(var/mob/living/silicon/robot/robot in SSmobs.mob_list)
		if(robot.module && robot.module.hide_on_manifest)
			continue
		silicon_entries += list(list(
			"name" = html_decode(robot.name),
			"rank" = html_decode("[robot.modtype] [robot.braintype]"),
			"status" = "",
			"mil_rank" = null,
			"mil_rank_title" = null,
			"mil_rank_job_prefix" = FALSE,
		))

	var/list/result = list()
	for(var/list/department as anything in dept_data)
		var/list/entries = department["entries"]
		if(length(entries))
			result += list(list(
				"id" = department["id"],
				"name" = department["name"],
				"entries" = entries,
			))
	return result

/datum/nano_module/program/crew_manifest/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	if(!program)
		data["PC_hasheader"] = FALSE
	data["has_printer"] = !!program?.computer?.get_component(PART_PRINTER)
	data["departments"] = build_manifest_departments()
	return data

/datum/nano_module/program/crew_manifest/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE

	switch(action)
		if("print")
			if(!program?.computer?.get_component(PART_PRINTER))
				return TRUE
			print_text(html_crew_manifest(TRUE), ui.user)
			return TRUE

	return FALSE
