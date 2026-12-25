/obj/machinery/power/turbine/attack_ai(mob/user)
	tgui_interact(user)

/obj/machinery/power/turbine/attack_ghost(mob/user)
	tgui_interact(user)

/obj/machinery/power/turbine/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/power/turbine/interact(mob/user)
	tgui_interact(user)

/obj/machinery/power/turbine/tgui_status(mob/user, datum/tgui_state/state)
	if(inoperable() && !isAI(user) && !isobserver(user))
		return STATUS_CLOSE
	if(!user.IsAdvancedToolUser() && !isobserver(user))
		return min(..(), STATUS_UPDATE)
	return ..()

/obj/machinery/power/turbine/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "GasTurbine", "Gas Turbine Generator")
		ui.open()

/obj/machinery/power/turbine/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return list(
		"connected" = !!compressor,
		"starter" = !!compressor?.starter,
		"rpm" = round(compressor ? compressor.rpm : 0),
		"power" = round(lastgen),
	)

/obj/machinery/power/turbine/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return TRUE

	if(action == "toggle_starter")
		if(!compressor)
			return FALSE
		compressor.starter = !compressor.starter
		return TRUE

	return FALSE

// --- Remote Turbine Computer ---

/obj/machinery/computer/turbine_computer/attack_ai(mob/user)
	tgui_interact(user)

/obj/machinery/computer/turbine_computer/attack_ghost(mob/user)
	tgui_interact(user)

/obj/machinery/computer/turbine_computer/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/computer/turbine_computer/interact(mob/user)
	tgui_interact(user)

/obj/machinery/computer/turbine_computer/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "TurbineComputer", "Gas Turbine Control")
		ui.open()

/obj/machinery/computer/turbine_computer/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return list(
		"connected" = !!compressor,
		"starter" = !!compressor?.starter,
		"rpm" = round(compressor ? compressor.rpm : 0),
		"power" = round(compressor?.turbine ? compressor.turbine.lastgen : 0),
		"temp" = round(compressor?.gas_contained ? compressor.gas_contained.temperature : 0, 0.1),
		"door_status" = !!door_status,
		"has_doors" = !!length(doors),
	)

/obj/machinery/computer/turbine_computer/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return TRUE

	var/mob/user = ui.user
	switch(action)
		if("toggle_starter")
			if(!compressor)
				return FALSE
			compressor.starter = !compressor.starter
			return TRUE

		if("toggle_doors")
			if(!length(doors))
				return FALSE
			var/opening = !door_status
			door_status = opening
			for(var/obj/machinery/door/blast/D in doors)
				if(opening)
					invoke_async(D, TYPE_PROC_REF(/obj/machinery/door, open))
				else
					invoke_async(D, TYPE_PROC_REF(/obj/machinery/door, close))
			return TRUE

		if("view")
			if(!compressor || !user?.client)
				return FALSE
			user.client.eye = compressor
			return TRUE

	return FALSE
