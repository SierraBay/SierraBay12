//base type for controllers of two-door systems
/obj/machinery/embedded_controller/radio/airlock
	// Setup parameters only
	radio_filter = RADIO_AIRLOCK
	program = /datum/computer/file/embedded_program/airlock
	var/tag_exterior_door
	var/tag_interior_door
	var/tag_airpump
	var/tag_chamber_sensor
	var/tag_exterior_sensor
	var/tag_interior_sensor
	var/tag_airlock_mech_sensor
	var/tag_shuttle_mech_sensor
	var/tag_secure = 0
	var/tag_air_alarm
	var/list/dummy_terminals = list()
	var/cycle_to_external_air = 0
	var/scrubber_assist = 0

/obj/machinery/embedded_controller/radio/airlock/Destroy()
	for(var/thing in dummy_terminals)
		var/obj/machinery/dummy_airlock_controller/dummy = thing
		dummy.master_controller = null
	dummy_terminals.Cut()
	return ..()

/obj/machinery/embedded_controller/radio/airlock/CanUseTopic(mob/user)
	if(!allowed(user))
		return min(STATUS_UPDATE, ..())
	else
		return ..()

//Advanced airlock controller for when you want a more versatile airlock controller - useful for turning simple access control rooms into airlocks
/obj/machinery/embedded_controller/radio/airlock/advanced_airlock_controller
	name = "advanced airlock controller"

/obj/machinery/embedded_controller/radio/airlock/advanced_airlock_controller/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/nanoui/master_ui = null, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

//Airlock controller for airlock control - most airlocks on the station use this
/obj/machinery/embedded_controller/radio/airlock/airlock_controller
	name = "airlock controller"
	tag_secure = 1

/obj/machinery/embedded_controller/radio/airlock/airlock_controller/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/nanoui/master_ui = null, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

//Access controller for door control - used in virology and the like
/obj/machinery/embedded_controller/radio/airlock/access_controller
	icon = 'icons/obj/doors/airlock_machines.dmi'
	name = "access controller"
	tag_secure = 1

/obj/machinery/embedded_controller/radio/airlock/access_controller/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/nanoui/master_ui = null, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/obj/machinery/embedded_controller/radio/airlock/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/embedded_controller/radio/airlock/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "AirlockController", name)
		ui.open()

/obj/machinery/embedded_controller/radio/airlock/proc/get_tgui_allowed_commands()
	var/static/list/allowed_commands = list(
		"cycle_ext",
		"cycle_int",
		"cycle_ext_door",
		"cycle_int_door",
		"force_ext",
		"force_int",
		"purge",
		"secure",
		"abort",
	)
	return allowed_commands

/obj/machinery/embedded_controller/radio/airlock/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(!istype(program))
		return FALSE

	if(!(action in get_tgui_allowed_commands()))
		return FALSE

	if(program.receive_user_command(action))
		update_processing() // [SIERRA-ADD]
		add_fingerprint(ui.user)
		return TRUE
	return FALSE

/obj/machinery/embedded_controller/radio/airlock/advanced_airlock_controller/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	if(!istype(program))
		return list("offline" = TRUE, "mode" = "advanced")
	return list(
		"mode" = "advanced",
		"chamber_pressure" = round(program.memory["chamber_sensor_pressure"]),
		"external_pressure" = round(program.memory["external_sensor_pressure"]),
		"internal_pressure" = round(program.memory["internal_sensor_pressure"]),
		"exterior_status" = program.memory["exterior_status"],
		"interior_status" = program.memory["interior_status"],
		"processing" = !!program.memory["processing"],
		"purge" = !!program.memory["purge"],
		"secure" = !!program.memory["secure"],
	)

/obj/machinery/embedded_controller/radio/airlock/airlock_controller/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	if(!istype(program))
		return list("offline" = TRUE, "mode" = "simple")
	return list(
		"mode" = "simple",
		"chamber_pressure" = round(program.memory["chamber_sensor_pressure"]),
		"exterior_status" = program.memory["exterior_status"],
		"interior_status" = program.memory["interior_status"],
		"processing" = !!program.memory["processing"],
	)

/obj/machinery/embedded_controller/radio/airlock/access_controller/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	if(!istype(program))
		return list("offline" = TRUE, "mode" = "access")
	return list(
		"mode" = "access",
		"exterior_status" = program.memory["exterior_status"],
		"interior_status" = program.memory["interior_status"],
		"processing" = !!program.memory["processing"],
	)
