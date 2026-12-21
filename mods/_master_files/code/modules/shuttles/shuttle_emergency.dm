/obj/machinery/computer/shuttle_control/emergency/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/computer/shuttle_control/emergency/tgui_interact(mob/user, datum/tgui/ui)
	var/datum/shuttle/autodock/ferry/emergency/shuttle = SSshuttle.shuttles[shuttle_tag]
	if(!istype(shuttle))
		to_chat(user, SPAN_WARNING("Unable to establish link with the shuttle."))
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "EmergencyShuttleConsole", "Shuttle Control")
		ui.open()

/obj/machinery/computer/shuttle_control/emergency/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/shuttle/autodock/ferry/emergency/shuttle = SSshuttle.shuttles[shuttle_tag]
	if(!istype(shuttle))
		return list("connected" = FALSE)

	var/shuttle_state
	switch(shuttle.moving_status)
		if(SHUTTLE_IDLE)
			shuttle_state = "idle"
		if(SHUTTLE_WARMUP)
			shuttle_state = "warmup"
		if(SHUTTLE_INTRANSIT)
			shuttle_state = "in_transit"

	var/shuttle_status
	switch(shuttle.process_state)
		if(IDLE_STATE)
			if(shuttle.in_use)
				shuttle_status = "Busy."
			else if(!shuttle.location)
				shuttle_status = "Standing-by at [GLOB.using_map.station_name]."
			else
				shuttle_status = "Standing-by at [GLOB.using_map.dock_name]."
		if(WAIT_LAUNCH, FORCE_LAUNCH)
			shuttle_status = "Shuttle has received command and will depart shortly."
		if(WAIT_ARRIVE)
			shuttle_status = "Proceeding to destination."
		if(WAIT_FINISH)
			shuttle_status = "Arriving at destination now."

	var/list/auth_list = list()
	if(!emagged)
		for(var/dna_hash in authorized)
			auth_list += list(list(
				"auth_name" = authorized[dna_hash],
				"auth_hash" = dna_hash,
			))
		while(length(auth_list) < req_authorizations)
			auth_list += list(list(
				"auth_name" = "",
				"auth_hash" = null,
			))
	else
		for(var/i in 1 to req_authorizations)
			auth_list += list(list(
				"auth_name" = "ERROR",
				"auth_hash" = null,
			))

	return list(
		"connected" = TRUE,
		"shuttle_status" = shuttle_status,
		"shuttle_state" = shuttle_state,
		"has_docking" = !!shuttle.active_docking_controller,
		"docking_status" = shuttle.active_docking_controller ? shuttle.active_docking_controller.get_docking_status() : null,
		"docking_override" = shuttle.active_docking_controller ? !!shuttle.active_docking_controller.override_enabled : null,
		"can_launch" = !!shuttle.can_launch(src),
		"can_cancel" = !!shuttle.can_cancel(src),
		"can_force" = !!shuttle.can_force(src),
		"auth_list" = auth_list,
		"has_auth" = !!has_authorization(),
		"emagged" = !!emagged,
		"req_authorizations" = req_authorizations,
	)

/obj/machinery/computer/shuttle_control/emergency/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	switch(action)
		if("removeid")
			var/dna_hash = params["auth_hash"]
			if(!istext(dna_hash) || !(dna_hash in authorized))
				return FALSE
			authorized -= dna_hash
			add_fingerprint(ui.user)
			return TRUE
		if("scanid")
			if(emagged)
				return FALSE
			var/mob/living/carbon/human/H = ui.user
			if(!istype(H))
				return FALSE
			if(!read_authorization(H.get_active_hand()))
				read_authorization(H.wear_id)
			add_fingerprint(ui.user)
			return TRUE
	return ..()
