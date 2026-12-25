/obj/machinery/door_timer/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/door_timer/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/door_timer/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "BrigTimer", name)
		ui.open()

/obj/machinery/door_timer/proc/tgui_build_flashes()
	var/list/flashes = list()
	for(var/obj/machinery/flasher/flash in targets)
		var/is_ready = !(flash.last_flash && (flash.last_flash + 150) > world.time)
		flashes += list(list(
			"ref" = "\ref[flash]",
			"name" = flash.name,
			"ready" = is_ready,
		))
	return flashes

/obj/machinery/door_timer/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/timeval = timing ? timeleft() : round(timetoset / 10)
	var/has_case_dossier = FALSE
	var/linked_offender = null
	var/linked_minutes = null
	var/active_sentences = 0
#ifdef MODPACK_CASE_DOSSIER
	has_case_dossier = TRUE
	if(linked_punishment && !QDELETED(linked_punishment))
		linked_offender = html_decode(linked_punishment.fields["offender_name"])
		linked_minutes = text2num(linked_punishment.fields["brig_minutes"])
	for(var/datum/computer_file/data/punishment/P as anything in GLOB.all_punishments)
		if(!QDELETED(P) && P.is_active_brig_sentence())
			active_sentences++
#endif
	return list(
		"id" = id,
		"timing" = !!timing,
		"minutes" = floor(timeval / 60),
		"seconds" = timeval % 60,
		"time_left" = timeval,
		"has_access" = !!allowed(user),
		"inoperable" = !!inoperable(),
		"flashes" = tgui_build_flashes(),
		"has_case_dossier" = has_case_dossier,
		"linked_offender" = linked_offender,
		"linked_minutes" = linked_minutes,
		"active_sentences" = active_sentences,
	)

#ifdef MODPACK_CASE_DOSSIER
/obj/machinery/door_timer/proc/tgui_load_punishment(mob/user)
	if(timing)
		return FALSE
	var/list/options = list()
	var/list/lookup = list()
	var/list/used_labels = list()
	for(var/datum/computer_file/data/punishment/P as anything in GLOB.all_punishments)
		if(QDELETED(P) || !P.is_active_brig_sentence())
			continue
		var/offender = html_decode(P.fields["offender_name"])
		var/auth = html_decode(P.fields["authorized_by"])
		var/label = "[offender] - [P.fields["brig_minutes"]] min ([auth])"
		label = avoid_assoc_duplicate_keys(label, used_labels)
		options += label
		lookup[label] = P

	if(!LAZYLEN(options))
		to_chat(user, SPAN_WARNING("No active brig sentences found in SecMate."))
		return FALSE

	var/choice = tgui_input_list(user, "Select a sentence to load into [id].", "SecMate", options)
	if(!choice || timing || !allowed(user))
		return FALSE

	var/datum/computer_file/data/punishment/P = lookup[choice]
	if(!istype(P) || QDELETED(P) || !(P in GLOB.all_punishments) || !P.is_active_brig_sentence())
		return FALSE
	linked_punishment = P
	timeset(text2num(P.fields["brig_minutes"]) * 60)
	to_chat(user, SPAN_NOTICE("Loaded [P.fields["brig_minutes"]] minute sentence for [html_decode(P.fields["offender_name"])]."))
	return TRUE
#endif

/obj/machinery/door_timer/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/mob/user = ui.user
	if(!allowed(user))
		return FALSE
	switch(action)
		if("toggle")
			if(timing)
				timer_end()
			else
				if(timer_start() && timetoset > 18000)
					log_and_message_admins("has started a brig timer over 30 minutes in length!", user, loc)
		if("flash")
			var/target_ref = params["ref"]
			if(istext(target_ref) && length(target_ref))
				var/obj/machinery/flasher/F = locate(target_ref)
				if(!istype(F) || !(F in targets))
					return FALSE
				F.flash()
			else
				for(var/obj/machinery/flasher/F in targets)
					F.flash()
		if("adjust")
			if(timing)
				return FALSE
			var/raw = istext(params["adjust"]) ? text2num(params["adjust"]) : params["adjust"]
			if(!isnum(raw) || !(raw in list(-600, -100, 100, 600)))
				return FALSE
			timetoset = clamp(timetoset + raw, 0, 36000)
		if("set_time")
			if(timing)
				return FALSE
			var/raw_sec = istext(params["seconds"]) ? text2num(params["seconds"]) : params["seconds"]
			if(!isnum(raw_sec))
				return FALSE
			timeset(clamp(round(raw_sec), 0, 3600))
		if("preset")
			if(timing)
				return FALSE
			switch(params["preset"])
				if("short")
					timeset(180)
				if("medium")
					timeset(300)
				if("long")
					timeset(600)
				else
					return FALSE
#ifdef MODPACK_CASE_DOSSIER
		if("load_punishment")
			if(!tgui_load_punishment(user))
				return FALSE
		if("clear_punishment")
			if(timing || !linked_punishment)
				return FALSE
			linked_punishment = null
#endif
		else
			return FALSE
	update_icon()
	add_fingerprint(user)
	return TRUE
