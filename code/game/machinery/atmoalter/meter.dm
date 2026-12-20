/obj/machinery/meter
	name = "meter"
	desc = "A gas flow meter."
	icon = 'icons/obj/atmospherics/meter.dmi'
	icon_state = "meterX"
	var/atom/target = null //A pipe for the base type
	var/last_reconcile_seq = -1 // [SIERRA-ADD]
	var/last_network_id = 0 // [SIERRA-ADD] - Leak-free identity check (no strong datum ref)
	var/last_target_pipe = FALSE // [SIERRA-ADD]
	anchored = TRUE
	power_channel = ENVIRON
	idle_power_usage = 15

	uncreated_component_parts = list(
		/obj/item/stock_parts/power/apc
	)
	public_variables = list(
		/singleton/public_access/public_variable/gas,
		/singleton/public_access/public_variable/pressure,
		/singleton/public_access/public_variable/temperature
	)
	stock_part_presets = list(/singleton/stock_part_preset/radio/basic_transmitter/meter = 1)

	frame_type = /obj/item/machine_chassis/pipe_meter
	construct_state = /singleton/machine_construction/default/item_chassis
	base_type = /obj/machinery/meter

/obj/machinery/meter/Initialize()
	. = ..()
	if(!target)
		set_target(locate(/obj/machinery/atmospherics/pipe) in loc)
	if(!target)
		set_target(loc)

/obj/machinery/meter/proc/set_target(atom/new_target)
	clear_target()
	target = new_target
	last_reconcile_seq = -1 // [SIERRA-ADD]
	last_network_id = 0 // [SIERRA-ADD]
	last_target_pipe = istype(target, /obj/machinery/atmospherics/pipe) // [SIERRA-ADD]
	GLOB.destroyed_event.register(target, src, PROC_REF(clear_target))
	if(!inoperable()) // [SIERRA-ADD]
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)

/obj/machinery/meter/proc/clear_target()
	if(target)
		GLOB.destroyed_event.unregister(target, src)
		target = null
	last_reconcile_seq = -1 // [SIERRA-ADD]
	last_network_id = 0 // [SIERRA-ADD]
	last_target_pipe = FALSE // [SIERRA-ADD]

// [SIERRA-ADD]
/obj/machinery/meter/power_change()
	. = ..()
	if(target && !inoperable())
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)

/obj/machinery/meter/on_revive()
	. = ..()
	if(target && !inoperable())
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)
// [/SIERRA-ADD]

/obj/machinery/meter/return_air()
	if(target)
		return target.return_air()
	return ..()

/obj/machinery/meter/Destroy()
	clear_target()
	. = ..()

/obj/machinery/meter/Process()
	// [SIERRA-EDIT] - Sleep when disconnected/inoperable, read zone/pipe air without dirtying SSair, skip unchanged pipe networks.
	if(!target)
		if(icon_state != "meterX")
			icon_state = "meterX"
		return PROCESS_KILL

	if(inoperable())
		if(icon_state != "meter0")
			icon_state = "meter0"
		return PROCESS_KILL

	var/datum/gas_mixture/environment
	if(last_target_pipe)
		var/obj/machinery/atmospherics/pipe/pipe = target
		var/datum/pipe_network/net = pipe.parent?.network
		if(net)
			// [SIERRA-EDIT] - Single-gas networks never bump reconcile_seq in equalize_gases().
			if(length(net.gases) > 1 && net.id == last_network_id && net.reconcile_seq == last_reconcile_seq)
				return
			last_network_id = net.id
			last_reconcile_seq = net.reconcile_seq
			environment = pipe.parent.air
		else
			environment = pipe.parent ? pipe.parent.air : return_air()
	else if(isturf(target))
		var/turf/simulated/location = target
		if(istype(location) && location.zone && !location.zone.invalid)
			environment = location.zone.air
		else
			environment = return_air()
	else
		environment = return_air()

	if(!environment)
		if(icon_state != "meterX")
			icon_state = "meterX"
		return 0

	var/env_pressure = environment.return_pressure()
	var/new_state
	if(env_pressure <= 0.15*ONE_ATMOSPHERE)
		new_state = "meter0"
	else if(env_pressure <= 1.8*ONE_ATMOSPHERE)
		var/val = round(env_pressure/(ONE_ATMOSPHERE*0.3) + 0.5)
		new_state = "meter1_[val]"
	else if(env_pressure <= 30*ONE_ATMOSPHERE)
		var/val = round(env_pressure/(ONE_ATMOSPHERE*5)-0.35) + 1
		new_state = "meter2_[val]"
	else if(env_pressure <= 59*ONE_ATMOSPHERE)
		var/val = round(env_pressure/(ONE_ATMOSPHERE*5) - 6) + 1
		new_state = "meter3_[val]"
	else
		new_state = "meter4"
	if(icon_state != new_state)
		icon_state = new_state
	// [/SIERRA-EDIT]


/obj/machinery/meter/examine(mob/user, distance)
	. = ..()

	if(distance > 3 && !(istype(user, /mob/living/silicon/ai) || isghost(user)))
		to_chat(user, SPAN_WARNING("You are too far away to read it."))

	else if(inoperable())
		to_chat(user, SPAN_WARNING("The display is off."))

	else if(src.target)
		var/datum/gas_mixture/environment = target.return_air()
		if(environment)
			to_chat(user, "The pressure gauge reads [round(environment.return_pressure(), 0.01)] kPa; [round(environment.temperature,0.01)]K ([round(environment.temperature-T0C,0.01)]&deg;C)")
		else
			to_chat(user, "The sensor error light is blinking.")
	else
		to_chat(user, "The connect error light is blinking.")


/obj/machinery/meter/interface_interact(mob/user)
	if (!target)
		log_debug(append_admin_tools("\A [src] interacted with by \the [user] had no target.", user, get_turf(src)))
		to_chat(user, SPAN_WARNING("\The [src] has no target! This might be a bug. Please report it."))
		return TRUE
	var/datum/gas_mixture/environment = target.return_air()
	to_chat(user, "The pressure gauge reads [round(environment.return_pressure(), 0.01)] kPa; [round(environment.temperature,0.01)]K ([round(environment.temperature-T0C,0.01)]&deg;C)")
	return TRUE

// turf meter -- prioritizes turfs over pipes for target acquisition

/obj/machinery/meter/turf/Initialize()
	if (!target)
		set_target(loc)
	. = ..()

/obj/machinery/meter/starts_with_radio
	uncreated_component_parts = list(
		/obj/item/stock_parts/radio/transmitter/basic/buildable,
		/obj/item/stock_parts/power/apc/buildable
	)

/singleton/stock_part_preset/radio/basic_transmitter/meter
	transmit_on_tick = list(
		"pressure" = /singleton/public_access/public_variable/pressure,
	)
	frequency = ATMOS_TANK_FREQ
