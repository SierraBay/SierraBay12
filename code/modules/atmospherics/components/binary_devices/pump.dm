/*
Every cycle, the pump uses the air in air_in to try and make air_out the perfect pressure.

node1, air1, network1 correspond to input
node2, air2, network2 correspond to output

Thus, the two variables affect pump operation are set in New():
	air1.volume
		This is the volume of gas available to the pump that may be transfered to the output
	air2.volume
		Higher quantities of this cause more air to be perfected later
			but overall network volume is also increased as this increases...
*/

/obj/machinery/atmospherics/binary/pump
	icon = 'icons/atmos/pump.dmi'
	icon_state = "map_off"
	level = ATOM_LEVEL_OVER_TILE

	name = "gas pump"
	desc = "A pump."

	var/target_pressure = ONE_ATMOSPHERE

	//var/max_volume_transfer = 10000

	use_power = POWER_USE_OFF
	init_flags = FLAGS_OFF // [SIERRA-ADD] - Unqueue when off or inoperable
	idle_power_usage = 150		//internal circuitry, friction losses and stuff
	power_rating = 30000			// 30000 W ~ 40 HP
	identifier = "AGP"

	var/max_pressure_setting = MAX_PUMP_PRESSURE

	connect_types = CONNECT_TYPE_REGULAR|CONNECT_TYPE_FUEL
	build_icon_state = "pump"

	uncreated_component_parts = list(
		/obj/item/stock_parts/power/apc
	)
	public_variables = list(
		/singleton/public_access/public_variable/input_toggle,
		/singleton/public_access/public_variable/identifier,
		/singleton/public_access/public_variable/use_power,
		/singleton/public_access/public_variable/pump_target_output
	)
	public_methods = list(
		/singleton/public_access/public_method/toggle_power,
		/singleton/public_access/public_method/refresh
	)
	stock_part_presets = list(
		/singleton/stock_part_preset/radio/receiver/pump = 1,
		/singleton/stock_part_preset/radio/event_transmitter/pump = 1
	)

	frame_type = /obj/item/pipe
	construct_state = /singleton/machine_construction/default/item_chassis
	base_type = /obj/machinery/atmospherics/binary/pump

/obj/machinery/atmospherics/binary/pump/Initialize()
	. = ..()
	air1.volume = ATMOS_DEFAULT_VOLUME_PUMP
	air2.volume = ATMOS_DEFAULT_VOLUME_PUMP
	// [SIERRA-ADD]
	if(use_power && !inoperable())
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)

/obj/machinery/atmospherics/binary/pump/power_change()
	. = ..()
	if(use_power && !inoperable())
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)

/obj/machinery/atmospherics/binary/pump/update_use_power(new_use_power)
	..()
	if(use_power && !inoperable())
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)

/obj/machinery/atmospherics/binary/pump/set_broken(new_state, cause)
	. = ..()
	if(. && !new_state && use_power && !inoperable())
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)
	// [/SIERRA-ADD]

/obj/machinery/atmospherics/binary/pump/AltClick()
	Topic(src, list("power" = "1"))
	return TRUE

/obj/machinery/atmospherics/binary/pump/on
	icon_state = "map_on"
	use_power = POWER_USE_IDLE


/obj/machinery/atmospherics/binary/pump/on_update_icon()
	if(!powered())
		icon_state = "off"
	else
		icon_state = "[use_power ? "on" : "off"]"

/obj/machinery/atmospherics/binary/pump/update_underlays()
	if(..())
		underlays.Cut()
		var/turf/T = get_turf(src)
		if(!istype(T))
			return
		add_underlay(T, node1, turn(dir, -180))
		add_underlay(T, node2, dir)

/obj/machinery/atmospherics/binary/pump/hide(i)
	update_underlays()

/obj/machinery/atmospherics/binary/pump/Process()
	last_power_draw = 0
	last_flow_rate = 0

	if((inoperable()) || !use_power)
		return PROCESS_KILL // [SIERRA-EDIT]

	var/power_draw = -1
	var/pressure_delta = target_pressure - air2.return_pressure()

	if(pressure_delta > 0.01 && air1.temperature > 0)
		//Figure out how much gas to transfer to meet the target pressure.
		var/transfer_moles = calculate_transfer_moles(air1, air2, pressure_delta, (network2)? network2.volume : 0)
		power_draw = pump_gas(src, air1, air2, transfer_moles, power_rating)

	if (power_draw >= 0)
		last_power_draw = power_draw
		use_power_oneoff(power_draw)

		if(network1)
			network1.update = 1

		if(network2)
			network2.update = 1

	return 1

/obj/machinery/atmospherics/binary/pump/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/atmospherics/binary/pump/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/atmospherics/binary/pump/Topic(href,href_list)
	if((. = ..())) return

	if(href_list["power"])
		update_use_power(!use_power)
		. = 1

	switch(href_list["set_press"])
		if ("min")
			target_pressure = 0
			. = 1
		if ("max")
			target_pressure = max_pressure_setting
			. = 1
		if ("set")
			var/new_pressure = input(usr,"Enter new output pressure (0-[max_pressure_setting]kPa)","Pressure control",src.target_pressure) as num
			src.target_pressure = clamp(new_pressure, 0, max_pressure_setting)
			. = 1

	if(.)
		src.update_icon()

/obj/machinery/atmospherics/binary/pump/cannot_transition_to(state_path, mob/user)
	if(state_path == /singleton/machine_construction/default/deconstructed)
		if (is_powered() && use_power)
			return SPAN_WARNING("You cannot take this [src] apart, turn it off first.")
		var/datum/gas_mixture/int_air = return_air()
		var/datum/gas_mixture/env_air = loc.return_air()
		if ((int_air.return_pressure()-env_air.return_pressure()) > 2*ONE_ATMOSPHERE)
			return SPAN_WARNING("You cannot take this [src] apart, it too exerted due to internal pressure.")
	return ..()

/singleton/public_access/public_variable/pump_target_output
	expected_type = /obj/machinery/atmospherics/binary/pump
	name = "output pressure"
	desc = "The output pressure of the pump."
	can_write = TRUE
	has_updates = FALSE
	var_type = IC_FORMAT_NUMBER

/singleton/public_access/public_variable/pump_target_output/access_var(obj/machinery/atmospherics/binary/pump/machine)
	return machine.target_pressure

/singleton/public_access/public_variable/pump_target_output/write_var(obj/machinery/atmospherics/binary/pump/machine, new_value)
	new_value = clamp(new_value, 0, machine.max_pressure_setting)
	. = ..()
	if(.)
		machine.target_pressure = new_value

/singleton/stock_part_preset/radio/event_transmitter/pump
	frequency = PUMP_FREQ
	filter = RADIO_ATMOSIA
	event = /singleton/public_access/public_variable/input_toggle
	transmit_on_event = list(
		"device" = /singleton/public_access/public_variable/identifier,
		"power" = /singleton/public_access/public_variable/use_power,
		"target_output" = /singleton/public_access/public_variable/pump_target_output
	)

/singleton/stock_part_preset/radio/receiver/pump
	frequency = PUMP_FREQ
	filter = RADIO_ATMOSIA
	receive_and_call = list(
		"power_toggle" = /singleton/public_access/public_method/toggle_power,
		"status" = /singleton/public_access/public_method/refresh
	)
	receive_and_write = list(
		"set_power" = /singleton/public_access/public_variable/use_power,
		"set_output_pressure" = /singleton/public_access/public_variable/pump_target_output
	)

/obj/machinery/atmospherics/binary/pump/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/atmospherics/binary/pump/tgui_status(mob/user, datum/tgui_state/state)
	if(inoperable())
		return STATUS_CLOSE
	return min(..(), CanUseTopic(user))

/obj/machinery/atmospherics/binary/pump/tgui_interact(mob/user, datum/tgui/ui)
	if(inoperable())
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "GasPump", name)
		ui.open()

/obj/machinery/atmospherics/binary/pump/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return list(
		"on" = !!use_power,
		"pressure_set" = round(target_pressure, 0.01),
		"max_pressure" = max_pressure_setting,
		"default_pressure" = ONE_ATMOSPHERE,
		"last_flow_rate" = round(last_flow_rate, 0.1),
		"last_power_draw" = round(last_power_draw),
		"max_power_draw" = power_rating,
	)

/obj/machinery/atmospherics/binary/pump/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	switch(action)
		if("power")
			update_use_power(!use_power)
		if("pressure")
			var/raw = params["value"]
			if(raw == "min")
				target_pressure = 0
			else if(raw == "max")
				target_pressure = max_pressure_setting
			else if(raw == "default")
				target_pressure = min(ONE_ATMOSPHERE, max_pressure_setting)
			else
				var/new_pressure = istext(raw) ? text2num(raw) : raw
				if(!isnum(new_pressure))
					return FALSE
				target_pressure = clamp(new_pressure, 0, max_pressure_setting)
		else
			return FALSE
	update_icon()
	add_fingerprint(ui.user)
	return TRUE
