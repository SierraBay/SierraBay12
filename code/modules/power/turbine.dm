/obj/machinery/compressor
	name = "compressor"
	desc = "The compressor stage of a gas turbine generator."
	icon = 'icons/obj/atmospherics/pipes.dmi'
	icon_state = "compressor"
	anchored = TRUE
	density = TRUE
	machine_name = "turbine control console"
	machine_desc = "Used to monitor, operate, and configure a connected gas turbine."
	var/obj/machinery/power/turbine/turbine
	var/datum/gas_mixture/gas_contained
	var/turf/simulated/inturf
	var/starter = 0
	var/rpm = 0
	var/rpmtarget = 0
	var/capacity = 1e6
	var/comp_id = 0

/obj/machinery/power/turbine
	name = "gas turbine generator"
	desc = "A gas turbine used for backup power generation."
	icon = 'icons/obj/atmospherics/pipes.dmi'
	icon_state = "turbine"
	anchored = TRUE
	density = TRUE
	var/obj/machinery/compressor/compressor
	var/turf/simulated/outturf
	var/lastgen

/obj/machinery/computer/turbine_computer
	name = "gas turbine control computer"
	desc = "A computer to remotely control a gas turbine."
	icon = 'icons/obj/machines/computer.dmi'
	icon_keyboard = "tech_key"
	icon_screen = "turbinecomp"
	anchored = TRUE
	density = TRUE
	var/obj/machinery/compressor/compressor
	var/list/obj/machinery/door/blast/doors
	var/door_status = 0

// the inlet stage of the gas turbine electricity generator

/obj/machinery/compressor/Initialize()
	. = ..()
	gas_contained = new
	inturf = get_step(src, dir)
	turbine = locate() in get_step(src, get_dir(inturf, src))
	if(!turbine)
		set_broken(TRUE)
	else
		turbine.compressor = src

/obj/machinery/compressor/Destroy()
	if(turbine)
		turbine.compressor = null
		turbine.set_broken(TRUE)
		turbine = null
	QDEL_NULL(gas_contained)
	return ..()

#define COMPFRICTION 5e5
#define COMPSTARTERLOAD 2800

/obj/machinery/compressor/Process()
	if(!starter)
		return
	ClearOverlays()
	if(MACHINE_IS_BROKEN(src))
		return
	rpm = 0.9* rpm + 0.1 * rpmtarget
	var/datum/gas_mixture/environment = inturf.return_air()
	var/transfer_moles = environment.total_moles / 10
	//var/transfer_moles = rpm/10000*capacity
	var/datum/gas_mixture/removed = inturf.remove_air(transfer_moles)
	gas_contained.merge(removed)

	rpm = max(0, rpm - (rpm*rpm)/COMPFRICTION)


	if(starter && is_powered())
		use_power_oneoff(2800)
		if(rpm<1000)
			rpmtarget = 1000
	else
		if(rpm<1000)
			rpmtarget = 0



	if(rpm>50000)
		AddOverlays(image('icons/obj/atmospherics/pipes.dmi', "comp-o4", FLY_LAYER))
	else if(rpm>10000)
		AddOverlays(image('icons/obj/atmospherics/pipes.dmi', "comp-o3", FLY_LAYER))
	else if(rpm>2000)
		AddOverlays(image('icons/obj/atmospherics/pipes.dmi', "comp-o2", FLY_LAYER))
	else if(rpm>500)
		AddOverlays(image('icons/obj/atmospherics/pipes.dmi', "comp-o1", FLY_LAYER))
	 //TODO: DEFERRED

/obj/machinery/power/turbine/Initialize()
	..()
	outturf = get_step(src, dir)
	return INITIALIZE_HINT_LATELOAD

/obj/machinery/power/turbine/LateInitialize(mapload)
	if(!compressor) // It should have found us and subscribed.
		set_broken(TRUE)

/obj/machinery/power/turbine/Destroy()
	if(compressor)
		compressor.turbine = null
		compressor.set_broken(TRUE)
		compressor = null
	return ..()

#define TURBPRES 9000000
#define TURBGENQ 20000
#define TURBGENG 0.8

/obj/machinery/power/turbine/Process()
//[SIERRA-ADD]
	if(!compressor)
		return
//[SIERRA-ADD] Мод делать ради двух строк не хочу
	if(!compressor.starter)
		return
	ClearOverlays()
	if(MACHINE_IS_BROKEN(src))
		return
	lastgen = ((compressor.rpm / TURBGENQ)**TURBGENG) *TURBGENQ

	add_avail(lastgen)
	var/newrpm = ((compressor.gas_contained.temperature) * compressor.gas_contained.total_moles)/4
	newrpm = max(0, newrpm)

	if(!compressor.starter || newrpm > 1000)
		compressor.rpmtarget = newrpm

	if(compressor.gas_contained.total_moles>0)
		var/oamount = min(compressor.gas_contained.total_moles, (compressor.rpm+100)/35000*compressor.capacity)
		var/datum/gas_mixture/removed = compressor.gas_contained.remove(oamount)
		outturf.assume_air(removed)

	if(lastgen > 100)
		AddOverlays(image('icons/obj/atmospherics/pipes.dmi', "turb-o", FLY_LAYER))


	for(var/mob/M in viewers(1, src))
		if ((M.client && M.machine == src))
			src.interact(M)
	AutoUpdateAI(src)

/obj/machinery/power/turbine/interact(mob/user)
	tgui_interact(user)

/obj/machinery/power/turbine/CanUseTopic(mob/user, href_list)
	if(!user.IsAdvancedToolUser())
		to_chat(user, FEEDBACK_YOU_LACK_DEXTERITY)
		return min(..(), STATUS_UPDATE)
	return ..()

/obj/machinery/power/turbine/OnTopic(user, href_list)
	if(href_list["close"])
		close_browser(usr, "window=turbine")
		return TOPIC_HANDLED

	if(href_list["str"])
		compressor.starter = !compressor.starter
		. = TOPIC_REFRESH

	if(. == TOPIC_REFRESH)
		interact(user)


/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////



/obj/machinery/computer/turbine_computer/Initialize()
	. = ..()
	for(var/obj/machinery/compressor/C as anything in SSmachines.get_machinery_of_type(/obj/machinery/compressor))
		if(id_tag == C.comp_id)
			compressor = C
	doors = list()
	for(var/obj/machinery/door/blast/P as anything in SSmachines.get_machinery_of_type(/obj/machinery/door/blast))
		if(P.id_tag == id_tag)
			doors += P

/obj/machinery/computer/turbine_computer/Destroy()
	doors.Cut()
	compressor = null
	return ..()

/obj/machinery/computer/turbine_computer/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/computer/turbine_computer/interact(mob/user)
	tgui_interact(user)



/obj/machinery/computer/turbine_computer/OnTopic(user, href_list)
	if( href_list["view"] )
		usr.client.eye = src.compressor
		. = TOPIC_HANDLED
	else if( href_list["str"] )
		src.compressor.starter = !src.compressor.starter
		. = TOPIC_REFRESH
	else if (href_list["doors"])
		for(var/obj/machinery/door/blast/D in src.doors)
			if (door_status == 0)
				spawn( 0 )
					D.open()
					door_status = 1
			else
				spawn( 0 )
					D.close()
					door_status = 0
		. = TOPIC_REFRESH
	else if( href_list["close"] )
		close_browser(user, "window=computer")
		return TOPIC_HANDLED

	if(. == TOPIC_REFRESH)
		interact(user)

/obj/machinery/power/turbine/attack_ai(mob/user)
	tgui_interact(user)

/obj/machinery/power/turbine/attack_ghost(mob/user)
	tgui_interact(user)

/obj/machinery/power/turbine/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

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
