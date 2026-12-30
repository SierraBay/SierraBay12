#define REGULATE_NONE	0
#define REGULATE_INPUT	1	//shuts off when input side is below the target pressure
#define REGULATE_OUTPUT	2	//shuts off when output side is above the target pressure

/obj/machinery/atmospherics/binary/passive_gate
	icon = 'icons/atmos/passive_gate.dmi'
	icon_state = "map_off"
	level = ATOM_LEVEL_OVER_TILE

	name = "pressure regulator"
	desc = "A one-way air valve that can be used to regulate input or output pressure, and flow rate. Does not require power."

	use_power = POWER_USE_OFF
	uncreated_component_parts = null
	interact_offline = 1
	var/unlocked = 0	//If 0, then the valve is locked closed, otherwise it is open(-able, it's a one-way valve so it closes if gas would flow backwards).
	var/target_pressure = ONE_ATMOSPHERE
	var/max_pressure_setting = MAX_PUMP_PRESSURE
	var/set_flow_rate = ATMOS_DEFAULT_VOLUME_PUMP * 2.5
	var/regulate_mode = REGULATE_OUTPUT

	var/flowing = 0	//for icons - becomes zero if the valve closes itself due to regulation mode

	var/frequency = 0
	var/id = null
	var/datum/radio_frequency/radio_connection

	connect_types = CONNECT_TYPE_REGULAR|CONNECT_TYPE_FUEL
	build_icon_state = "passivegate"

/obj/machinery/atmospherics/binary/passive_gate/on
	unlocked = 1
	icon_state = "map_on"

/obj/machinery/atmospherics/binary/passive_gate/Initialize()
	. = ..()
	air1.volume = ATMOS_DEFAULT_VOLUME_PUMP * 2.5
	air2.volume = ATMOS_DEFAULT_VOLUME_PUMP * 2.5

/obj/machinery/atmospherics/binary/passive_gate/on_update_icon()
	icon_state = (unlocked && flowing)? "on" : "off"

/obj/machinery/atmospherics/binary/passive_gate/update_underlays()
	if(..())
		underlays.Cut()
		var/turf/T = get_turf(src)
		if(!istype(T))
			return
		add_underlay(T, node1, turn(dir, 180))
		add_underlay(T, node2, dir)

/obj/machinery/atmospherics/binary/passive_gate/hide(i)
	update_underlays()

/obj/machinery/atmospherics/binary/passive_gate/Process()
	..()

	last_flow_rate = 0

	if(!unlocked)
		return 0

	var/output_starting_pressure = air2.return_pressure()
	var/input_starting_pressure = air1.return_pressure()

	var/pressure_delta
	switch (regulate_mode)
		if (REGULATE_INPUT)
			pressure_delta = input_starting_pressure - target_pressure
		if (REGULATE_OUTPUT)
			pressure_delta = target_pressure - output_starting_pressure

	//-1 if pump_gas() did not move any gas, >= 0 otherwise
	var/returnval = -1
	if((regulate_mode == REGULATE_NONE || pressure_delta > 0.01) && (air1.temperature > 0 || air2.temperature > 0))	//since it's basically a valve, it makes sense to check both temperatures
		flowing = 1

		//flow rate limit
		var/transfer_moles = (set_flow_rate/air1.volume)*air1.total_moles

		//Figure out how much gas to transfer to meet the target pressure.
		switch (regulate_mode)
			if (REGULATE_INPUT)
				transfer_moles = min(transfer_moles, calculate_transfer_moles(air2, air1, pressure_delta, (network1)? network1.volume : 0))
			if (REGULATE_OUTPUT)
				transfer_moles = min(transfer_moles, calculate_transfer_moles(air1, air2, pressure_delta, (network2)? network2.volume : 0))

		//pump_gas() will return a negative number if no flow occurred
		returnval = pump_gas_passive(src, air1, air2, transfer_moles)

	if (returnval >= 0)
		if(network1)
			network1.update = 1

		if(network2)
			network2.update = 1

	if (last_flow_rate)
		flowing = 1

	update_icon()


//Radio remote control

/obj/machinery/atmospherics/binary/passive_gate/proc/set_frequency(new_frequency)
	radio_controller.remove_object(src, frequency)
	frequency = new_frequency
	if(frequency)
		radio_connection = radio_controller.add_object(src, frequency, object_filter = RADIO_ATMOSIA)

// [SIERRA-ADD]
/obj/machinery/atmospherics/binary/passive_gate/set_variable_value(varname, value)
	. = ..()
	if(varname == "id")
		radio_connection?.invalidate_receiver_index(RADIO_ATMOSIA)
// [/SIERRA-ADD]

/obj/machinery/atmospherics/binary/passive_gate/proc/broadcast_status()
	if(!radio_connection)
		return 0

	var/datum/signal/signal = new
	signal.transmission_method = 1 //radio signal
	signal.source = src

	signal.data = list(
		"tag" = id,
		"device" = "AGP",
		"power" = unlocked,
		"target_output" = target_pressure,
		"regulate_mode" = regulate_mode,
		"set_flow_rate" = set_flow_rate,
		"sigtype" = "status"
	)

	radio_connection.post_signal(src, signal, radio_filter = RADIO_ATMOSIA)

	return 1

/obj/machinery/atmospherics/binary/passive_gate/Initialize()
	. = ..()
	if(frequency)
		set_frequency(frequency)

/obj/machinery/atmospherics/binary/passive_gate/Destroy()
	unregister_radio(src, frequency)
	. = ..()

/obj/machinery/atmospherics/binary/passive_gate/receive_signal(datum/signal/signal)
	if(!signal.data["tag"] || (signal.data["tag"] != id) || (signal.data["sigtype"]!="command"))
		return 0

	if("set_power" in signal.data)
		unlocked = text2num(signal.data["set_power"])

	if("power_toggle" in signal.data)
		unlocked = !unlocked

	if("set_target_pressure" in signal.data)
		target_pressure = text2num(signal.data["set_target_pressure"])
		target_pressure = clamp(target_pressure, 0, max_pressure_setting)

	if("set_regulate_mode" in signal.data)
		regulate_mode = text2num(signal.data["set_regulate_mode"])

	if("set_flow_rate" in signal.data)
		regulate_mode = text2num(signal.data["set_flow_rate"])

	if("status" in signal.data)
		spawn(2)
			broadcast_status()
		return //do not update_icon

	spawn(2)
		broadcast_status()
	update_icon()
	return

/obj/machinery/atmospherics/binary/passive_gate/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/atmospherics/binary/passive_gate/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)


/obj/machinery/atmospherics/binary/passive_gate/Topic(href,href_list)
	if(..()) return 1

	if(href_list["toggle_valve"])
		unlocked = !unlocked

	if(href_list["regulate_mode"])
		switch(href_list["regulate_mode"])
			if ("off") regulate_mode = REGULATE_NONE
			if ("input") regulate_mode = REGULATE_INPUT
			if ("output") regulate_mode = REGULATE_OUTPUT

	switch(href_list["set_press"])
		if ("min")
			target_pressure = 0
		if ("max")
			target_pressure = max_pressure_setting
		if ("set")
			var/new_pressure = input(usr,"Enter new output pressure (0-[max_pressure_setting]kPa)","Pressure Control",src.target_pressure) as num
			src.target_pressure = clamp(new_pressure, 0, max_pressure_setting)

	switch(href_list["set_flow_rate"])
		if ("min")
			set_flow_rate = 0
		if ("max")
			set_flow_rate = air1.volume
		if ("set")
			var/new_flow_rate = input(usr,"Enter new flow rate limit (0-[air1.volume]kPa)","Flow Rate Control",src.set_flow_rate) as num
			src.set_flow_rate = clamp(new_flow_rate, 0, air1.volume)

	usr.set_machine(src)	//Is this even needed with NanoUI?
	src.update_icon()
	src.add_fingerprint(usr)
	return

/obj/machinery/atmospherics/binary/passive_gate/use_tool(obj/item/W, mob/living/user, list/click_params)
	if(!isWrench(W))
		return ..()
	if (unlocked)
		to_chat(user, SPAN_WARNING("You cannot unwrench \the [src], turn it off first."))
		return TRUE
	var/datum/gas_mixture/int_air = return_air()
	var/datum/gas_mixture/env_air = loc.return_air()
	if ((int_air.return_pressure()-env_air.return_pressure()) > 2*ONE_ATMOSPHERE)
		to_chat(user, SPAN_WARNING("You cannot unwrench \the [src], it too exerted due to internal pressure."))
		return TRUE
	playsound(src.loc, 'sound/items/Ratchet.ogg', 50, 1)
	to_chat(user, SPAN_NOTICE("You begin to unfasten \the [src]..."))
	if (!do_after(user, (W.toolspeed * 4) SECONDS, src, DO_REPAIR_CONSTRUCT))
		return TRUE
	user.visible_message( \
		SPAN_NOTICE("\The [user] unfastens \the [src]."), \
		SPAN_NOTICE("You have unfastened \the [src]."), \
		"You hear ratchet.")
	new /obj/item/pipe(loc, src)
	qdel(src)
	return TRUE

#undef REGULATE_NONE
#undef REGULATE_INPUT
#undef REGULATE_OUTPUT

#define TGUI_REGULATE_NONE 0

#define TGUI_REGULATE_INPUT 1

#define TGUI_REGULATE_OUTPUT 2

/obj/machinery/atmospherics/binary/passive_gate/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/atmospherics/binary/passive_gate/tgui_status(mob/user, datum/tgui_state/state)
	return min(..(), CanUseTopic(user))

/obj/machinery/atmospherics/binary/passive_gate/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "PressureRegulator", name)
		ui.open()

/obj/machinery/atmospherics/binary/passive_gate/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return list(
		"on" = !!unlocked,
		"flowing" = !!flowing,
		"pressure_set" = round(target_pressure, 0.01),
		"max_pressure" = max_pressure_setting,
		"default_pressure" = ONE_ATMOSPHERE,
		"input_pressure" = round(air1.return_pressure(), 0.01),
		"output_pressure" = round(air2.return_pressure(), 0.01),
		"regulate_mode" = regulate_mode,
		"set_flow_rate" = round(set_flow_rate, 0.1),
		"max_flow_rate" = air1.volume,
		"last_flow_rate" = round(last_flow_rate, 0.1),
	)

/obj/machinery/atmospherics/binary/passive_gate/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	switch(action)
		if("toggle_valve")
			unlocked = !unlocked
		if("regulate_mode")
			var/mode = istext(params["mode"]) ? text2num(params["mode"]) : params["mode"]
			if(!(mode in list(TGUI_REGULATE_NONE, TGUI_REGULATE_INPUT, TGUI_REGULATE_OUTPUT)))
				return FALSE
			regulate_mode = mode
		if("set_pressure")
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
		if("set_flow_rate")
			var/raw = params["value"]
			if(raw == "min")
				set_flow_rate = 0
			else if(raw == "max")
				set_flow_rate = air1.volume
			else
				var/new_rate = istext(raw) ? text2num(raw) : raw
				if(!isnum(new_rate))
					return FALSE
				set_flow_rate = clamp(new_rate, 0, air1.volume)
		else
			return FALSE
	update_icon()
	add_fingerprint(ui.user)
	return TRUE

#undef TGUI_REGULATE_NONE

#undef TGUI_REGULATE_INPUT

#undef TGUI_REGULATE_OUTPUT
