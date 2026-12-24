/obj/machinery/shield_diffuser
	name = "shield diffuser"
	desc = "A small underfloor device specifically designed to disrupt energy barriers."
	icon = 'icons/obj/machines/shielding.dmi'
	icon_state = "fdiffuser_on"
	use_power = POWER_USE_ACTIVE
	idle_power_usage = 100
	active_power_usage = 2000
	anchored = TRUE
	density = FALSE
	level = ATOM_LEVEL_UNDER_TILE
	construct_state = /singleton/machine_construction/default/panel_closed
	uncreated_component_parts = null
	stat_immune = 0

	machine_name = "shield diffuser"
	machine_desc = "These floor-mounted devices prevent formation of shields above them, and are typically placed near front of external airlocks."

	var/alarm = 0
	var/enabled = 1
	init_flags = FLAGS_OFF // [SIERRA-ADD] - Only process while active or running proximity alarm

// [SIERRA-ADD]
/obj/machinery/shield_diffuser/proc/has_nearby_shield()
	var/turf/origin = get_turf(src)
	if(!origin)
		return FALSE
	for(var/direction in GLOB.cardinal)
		if(locate(/obj/shield) in get_step(origin, direction))
			return TRUE
	return FALSE

/obj/machinery/shield_diffuser/proc/update_processing()
	if(alarm || (enabled && !inoperable() && has_nearby_shield()))
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)

/obj/machinery/shield_diffuser/Initialize()
	. = ..()
	update_processing()

/obj/machinery/shield_diffuser/power_change()
	. = ..()
	update_processing()

/obj/machinery/shield_diffuser/set_broken(new_state, cause)
	. = ..()
	if(. && !new_state)
		update_processing()

/obj/machinery/shield_diffuser/set_variable_value(varname, value)
	. = ..()
	if(varname == "enabled" || varname == "alarm")
		update_processing()
// [/SIERRA-ADD]

/obj/machinery/shield_diffuser/Process()
	if(alarm)
		alarm--
		if(!alarm)
			update_icon()
			if(inoperable() || !enabled || !has_nearby_shield()) // [SIERRA-EDIT]
				return PROCESS_KILL
		return

	if(inoperable() || !enabled) // [SIERRA-EDIT]
		return PROCESS_KILL
	var/found_shield = FALSE // [SIERRA-ADD]
	for(var/direction in GLOB.cardinal)
		var/turf/simulated/shielded_tile = get_step(get_turf(src), direction)
		for(var/obj/shield/S in shielded_tile)
			found_shield = TRUE
			S.diffuse(5)
	if(!found_shield) // [SIERRA-ADD] - Sleep until /obj/shield/Initialize() wakes us.
		return PROCESS_KILL

/obj/machinery/shield_diffuser/on_update_icon()
	if(alarm)
		icon_state = "fdiffuser_emergency"
		return
	if(inoperable() || !enabled)
		icon_state = "fdiffuser_off"
	else
		icon_state = "fdiffuser_on"

/obj/machinery/shield_diffuser/interface_interact(mob/user)
	if(!CanInteract(user, DefaultTopicState()))
		return FALSE
	if(alarm)
		to_chat(user, "You press an override button on \the [src], re-enabling it.")
		alarm = 0
		if(enabled && !inoperable()) // [SIERRA-ADD]
			START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)
		update_icon()
		return TRUE
	enabled = !enabled
	update_use_power(enabled + 1)
	if(enabled && !inoperable()) // [SIERRA-ADD]
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)
	update_icon()
	to_chat(user, "You turn \the [src] [enabled ? "on" : "off"].")
	return TRUE

/obj/machinery/shield_diffuser/proc/meteor_alarm(duration)
	if(!duration)
		return
	alarm = round(max(alarm, duration))
	START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF) // [SIERRA-ADD]
	update_icon()

/obj/machinery/shield_diffuser/examine(mob/user)
	. = ..()
	to_chat(user, "It is [enabled ? "enabled" : "disabled"].")
	if(alarm)
		to_chat(user, "A red LED labeled \"Proximity Alarm\" is blinking on the control panel.")
