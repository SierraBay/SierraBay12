/obj/machinery/computer/area_atmos/attack_ai(mob/user)
	tgui_interact(user)

/obj/machinery/computer/area_atmos/attack_ghost(mob/user)
	tgui_interact(user)

/obj/machinery/computer/area_atmos/attack_hand(mob/user)
	// Bypass the legacy HTML fallback in code/game/machinery/atmoalter/area_atmos_computer.dm.
	if(!CanPhysicallyInteract(user))
		return FALSE
	if(!user.IsAdvancedToolUser())
		return TRUE
	if(ishuman(user))
		var/mob/living/carbon/human/H = user
		if(H.getBrainLoss() >= 80)
			visible_message(SPAN_WARNING("\The [H] stares cluelessly at \the [src]."))
			return TRUE
	if((. = component_attack_hand(user)))
		return TRUE
	if(wires && (. = wires.Interact(user)))
		return TRUE
	if((. = physical_attack_hand(user)))
		return TRUE
	if(CanUseTopic(user, DefaultTopicState()) > STATUS_CLOSE)
		return interface_interact(user)
	return FALSE

/obj/machinery/computer/area_atmos/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/computer/area_atmos/interact(mob/user)
	tgui_interact(user)

/obj/machinery/computer/area_atmos/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "AreaAtmosComputer", name)
		ui.open()

/obj/machinery/computer/area_atmos/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/scrubbers_data = list()
	for(var/obj/machinery/portable_atmospherics/powered/scrubber/huge/scrubber in connectedscrubbers)
		if(QDELETED(scrubber))
			continue
		scrubbers_data += list(list(
			"ref" = "\ref[scrubber]",
			"name" = scrubber.name,
			"on" = (scrubber.use_power == POWER_USE_ACTIVE),
			"pressure" = round(scrubber.air_contents ? scrubber.air_contents.return_pressure() : 0, 0.01),
			"flow_rate" = round(scrubber.last_flow_rate, 0.1),
			"load" = round(scrubber.last_power_draw),
		))

	return list(
		"zone" = zone,
		"status" = status,
		"scrubbers" = scrubbers_data,
	)

/obj/machinery/computer/area_atmos/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return TRUE

	switch(action)
		if("scan")
			status = ""
			scanscrubbers()
			return TRUE

		if("toggle")
			var/obj/machinery/portable_atmospherics/powered/scrubber/huge/scrubber = locate(params["ref"])
			if(!validscrubber(scrubber))
				status = "ERROR: Couldn't connect to scrubber!"
				connectedscrubbers -= scrubber
				return TRUE
			var/enable = istext(params["on"]) ? text2num(params["on"]) : params["on"]
			scrubber.update_use_power(enable ? POWER_USE_ACTIVE : POWER_USE_IDLE)
			scrubber.update_icon()
			status = ""
			return TRUE

	return FALSE

/obj/machinery/computer/area_atmos/scanscrubbers()
	connectedscrubbers.Cut()
	for(var/obj/machinery/portable_atmospherics/powered/scrubber/huge/scrubber in orange(range, src))
		connectedscrubbers += scrubber
	if(!length(connectedscrubbers))
		status = "ERROR: No scrubber found!"
	SStgui.update_uis(src)

/obj/machinery/computer/area_atmos/area/scanscrubbers()
	connectedscrubbers.Cut()
	var/area/A = get_area(src)
	if(!A)
		return
	for(var/obj/machinery/portable_atmospherics/powered/scrubber/huge/scrubber in A)
		connectedscrubbers += scrubber
	if(!length(connectedscrubbers))
		status = "ERROR: No scrubber found!"
	SStgui.update_uis(src)
