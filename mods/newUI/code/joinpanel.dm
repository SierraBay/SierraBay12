GLOBAL_TYPED_NEW(joinpanel_state, /datum/topic_state/joinpanel)

/datum/topic_state/joinpanel/can_use_topic(src_object, mob/user)
	return istype(user, /mob/new_player) ? STATUS_INTERACTIVE : STATUS_CLOSE

/datum/nano_module/joinpanel

/datum/nano_module/joinpanel/CanUseTopic(mob/user, datum/topic_state/state = GLOB.joinpanel_state)
	. = ..()

/datum/nano_module/joinpanel/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.joinpanel_state)
	tgui_interact(user)

/datum/nano_module/joinpanel/Topic(href, href_list, state)
	if(..())
		return TRUE
	if(istype(usr, /mob/new_player))
		var/mob/new_player/player = usr

		if(href_list["SelectedJob"])
			var/datum/job/job = SSjobs.get_by_title(href_list["SelectedJob"])

			if(!SSjobs.check_general_join_blockers(player, job))
				return FALSE

			var/singleton/species/S = GLOB.species_by_name[player.client.prefs.species]
			if(!player.check_species_allowed(S))
				return 0

			//[SIERRA-ADD] - XENO WHITELIST
			if(player.client.prefs.organ_data[BP_CHEST] == "cyborg")
				if(!whitelist_lookup(SPECIES_FBP, player.client.ckey) && player.client.prefs.species != SPECIES_IPC)
					to_chat(usr, "Нельзя зайти за ППТ без вайтлиста.")
					return FALSE
			//[/SIERRA-ADD]

			player.AttemptLateSpawn(job, player.client.prefs.spawnpoint)
			return TRUE

		if(href_list["join_as"])
			var/join_as = href_list["join_as"]
			var/datum/submap/submap = locate(href_list["submap"])
			if(submap.jobs[join_as])
				submap.join_as(player, submap.jobs[join_as])
				return TRUE

GLOBAL_TYPED_NEW(tgui_joinpanel_state, /datum/tgui_state/joinpanel)

/datum/tgui_state/joinpanel/can_use_topic(src_object, mob/user)
	return istype(user, /mob/new_player) ? STATUS_INTERACTIVE : STATUS_CLOSE

/datum/nano_module/joinpanel/tgui_state(mob/user)
	return GLOB.tgui_joinpanel_state

/datum/nano_module/joinpanel/tgui_host(mob/user)
	return src

/datum/nano_module/joinpanel/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "JoinPanel", "Choose Profession")
		ui.open()

/datum/nano_module/joinpanel/proc/tgui_build_main_departments(mob/user)
	var/list/main_jobs = list(
		list("name" = "Command", "jobs" = list(), "dep" = COM, "open" = 0, "color" = "#aac1ee"),
		list("name" = "Command Support", "jobs" = list(), "dep" = SPT, "open" = 0, "color" = "#aac1ee"),
		list("name" = "Engineering", "jobs" = list(), "dep" = ENG, "open" = 0, "color" = "#ffd699"),
		list("name" = "Security", "jobs" = list(), "dep" = SEC, "open" = 0, "color" = "#ff9999"),
		list("name" = "Miscellaneous", "jobs" = list(), "dep" = CIV, "open" = 0, "color" = "#ffffff", "colBreak" = 1),
		list("name" = "Synthetics", "jobs" = list(), "dep" = MSC, "open" = 0, "color" = "#ccffcc"),
		list("name" = "Service", "jobs" = list(), "dep" = SRV, "open" = 0, "color" = "#cccccc"),
		list("name" = "Medical", "jobs" = list(), "dep" = MED, "open" = 0, "color" = "#99ffe6"),
		list("name" = "Research", "jobs" = list(), "dep" = SCI, "open" = 0, "color" = "#e6b3e6", "colBreak" = 1),
		list("name" = "Supply", "jobs" = list(), "dep" = SUP, "open" = 0, "color" = "#ead4ae"),
		list("name" = "Exploration", "jobs" = list(), "dep" = EXP, "open" = 0, "color" = "#b9bd6f"),
	)
	for(var/list/category as anything in main_jobs)
		var/list/jobs = category["jobs"]
		var/dep_flag = category["dep"]
		for(var/datum/job/job as anything in SSjobs.primary_job_datums)
			if(!(job.department_flag & dep_flag))
				continue
			category["open"] += max(0, job.total_positions - job.current_positions)
			var/can_pick = user?.client && job.is_available(user.client) && !job.is_restricted(user.client.prefs)
			jobs += list(list(
				"title" = job.title,
				"head" = !!job.head_position,
				"positions" = job.current_positions,
				"total" = job.total_positions,
				"active" = job.get_active_count(),
				"canpick" = !!can_pick,
			))
	return main_jobs

/datum/nano_module/joinpanel/proc/tgui_build_submap_departments(mob/user)
	var/list/other_jobs = list()
	if(!SSmapping.submaps)
		return other_jobs
	for(var/datum/submap/submap as anything in SSmapping.submaps)
		if(!submap || !submap.available())
			continue
		var/list/jobs = list()
		for(var/job_key in submap.jobs)
			var/datum/job/job = submap.jobs[job_key]
			if(!istype(job))
				continue
			var/can_pick = user?.client && job.is_available(user.client) && !job.is_restricted(user.client.prefs)
			jobs += list(list(
				"title" = job.title,
				"job_key" = job_key,
				"head" = !!job.head_position,
				"positions" = job.current_positions,
				"total" = job.total_positions,
				"active" = job.get_active_count(),
				"canpick" = !!can_pick,
			))
		if(length(jobs))
			other_jobs += list(list(
				"name" = "[submap.name] ([submap.archetype.descriptor])",
				"ref" = "\ref[submap]",
				"color" = "#cccccc",
				"jobs" = jobs,
			))
	return other_jobs

/datum/nano_module/joinpanel/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/evac_code = null
	if(evacuation_controller.has_evacuated())
		evac_code = "The [station_name()] has been evacuated."
	else if(evacuation_controller.is_evacuating())
		if(evacuation_controller.emergency_evacuation)
			evac_code = "The [station_name()] is currently undergoing evacuation procedures."
		else
			evac_code = "The [station_name()] is currently undergoing crew transfer procedures."
	return list(
		"jobs" = tgui_build_main_departments(user),
		"otherJobs" = tgui_build_submap_departments(user),
		"code" = evac_code,
		"duration" = roundduration2text(),
	)

/datum/nano_module/joinpanel/proc/tgui_select_job(mob/new_player/player, title)
	if(!istext(title) || !length(title) || !player.client?.prefs)
		return FALSE
	var/datum/job/job = SSjobs.get_by_title(title)
	if(!istype(job) || !(job in SSjobs.primary_job_datums))
		return FALSE
	if(!SSjobs.check_general_join_blockers(player, job))
		return FALSE
	var/singleton/species/S = GLOB.species_by_name[player.client.prefs.species]
	if(!player.check_species_allowed(S))
		return FALSE
	if(player.client.prefs.organ_data[BP_CHEST] == "cyborg")
		if(!whitelist_lookup(SPECIES_FBP, player.client.ckey) && player.client.prefs.species != SPECIES_IPC)
			to_chat(player, "Нельзя зайти за ППТ без вайтлиста.")
			return FALSE
	player.AttemptLateSpawn(job, player.client.prefs.spawnpoint)
	return TRUE

/datum/nano_module/joinpanel/proc/tgui_join_submap(mob/new_player/player, submap_ref, job_key)
	if(!istext(submap_ref) || !length(submap_ref) || !istext(job_key) || !SSmapping.submaps)
		return FALSE
	var/datum/submap/submap = locate(submap_ref) in SSmapping.submaps
	if(!istype(submap) || !submap.available())
		return FALSE
	var/datum/job/job = submap.jobs[job_key]
	if(!istype(job))
		return FALSE
	submap.join_as(player, job)
	return TRUE

/datum/nano_module/joinpanel/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(!istype(ui.user, /mob/new_player))
		return FALSE
	var/mob/new_player/player = ui.user
	switch(action)
		if("select_job")
			return tgui_select_job(player, params["title"])
		if("join_submap")
			return tgui_join_submap(player, params["submap_ref"], params["job_key"])
	return FALSE
