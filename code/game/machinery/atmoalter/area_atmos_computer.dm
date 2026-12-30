/obj/machinery/computer/area_atmos
	name = "area air control"
	desc = "A computer used to control the stationary scrubbers and pumps in the area."
	icon_keyboard = "atmos_key"
	icon_screen = "area_atmos"
	light_color = "#e6ffff"
	machine_name = "area air control console"
	machine_desc = "A larger and less complex form of air alarm that allows configuration of an area's vents and scrubbers."
	construct_state = /singleton/machine_construction/default/panel_closed/computer/cannot_print
	var/list/connectedscrubbers = list()
	var/status = ""
	var/range = 25
	var/zone = "This computer is working on a wireless range, the range is currently limited to 25 meters."


/obj/machinery/computer/area_atmos/Destroy()
	connectedscrubbers.Cut()
	return ..()


/obj/machinery/computer/area_atmos/New()
	..()
	spawn(10)
		scanscrubbers()


/obj/machinery/computer/area_atmos/attack_ai(mob/user)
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


/obj/machinery/computer/area_atmos/Topic(href, href_list)
	if (..())
		return
	usr.set_machine(src)
	if(href_list["scan"])
		scanscrubbers()
	else if(href_list["toggle"])
		var/obj/machinery/portable_atmospherics/powered/scrubber/huge/scrubber = locate(href_list["scrub"])
		if (!validscrubber(scrubber))
			spawn(20)
				status = "ERROR: Couldn't connect to scrubber! (timeout)"
				connectedscrubbers -= scrubber
				updateUsrDialog()
			return
		scrubber.update_use_power(text2num(href_list["toggle"]) ? POWER_USE_ACTIVE : POWER_USE_IDLE)
		scrubber.update_icon()


/obj/machinery/computer/area_atmos/proc/validscrubber(obj/machinery/portable_atmospherics/powered/scrubber/huge/scrubber)
	if (!istype(scrubber))
		return FALSE
	if (scrubber.z != z)
		return FALSE
	if (get_dist(scrubber, src) > range)
		return FALSE
	return TRUE

/obj/machinery/computer/area_atmos/proc/scanscrubbers()
	connectedscrubbers.Cut()
	for(var/obj/machinery/portable_atmospherics/powered/scrubber/huge/scrubber in orange(range, src))
		connectedscrubbers += scrubber
	if(!length(connectedscrubbers))
		status = "ERROR: No scrubber found!"
	SStgui.update_uis(src)


/obj/machinery/computer/area_atmos/area
	zone = "This computer is working in a wired network limited to this area."


/obj/machinery/computer/area_atmos/area/validscrubber(obj/machinery/portable_atmospherics/powered/scrubber/huge/scrubber)
	if (!istype(scrubber))
		return FALSE
	var/area/A = get_area(src)
	if (!A)
		return FALSE
	var/area/B = get_area(scrubber)
	if (!B)
		return FALSE
	if (A != B)
		return FALSE
	return TRUE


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

/obj/machinery/computer/area_atmos/attack_ghost(mob/user)
	tgui_interact(user)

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
