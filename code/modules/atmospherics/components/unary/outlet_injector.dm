/obj/machinery/atmospherics/unary/outlet_injector
	icon = 'icons/atmos/injector.dmi'
	icon_state = "map_injector"

	name = "injector"
	desc = "Passively injects air into its surroundings. Has a valve attached to it that can control flow rate."

	use_power = POWER_USE_OFF
	init_flags = FLAGS_OFF // [SIERRA-ADD] - Unqueue when off or inoperable
	idle_power_usage = 150		//internal circuitry, friction losses and stuff
	power_rating = 45000	//45000 W ~ 60 HP

	var/injecting = 0

	var/volume_rate = 50	//flow rate limit

	var/frequency = 1439
	var/id = null
	var/datum/radio_frequency/radio_connection


	level = ATOM_LEVEL_UNDER_TILE

	connect_types = CONNECT_TYPE_REGULAR|CONNECT_TYPE_FUEL

	build_icon = 'icons/atmos/injector.dmi'
	build_icon_state = "map_injector"

/obj/machinery/atmospherics/unary/outlet_injector/Initialize()
	. = ..()
	//Give it a small reservoir for injecting. Also allows it to have a higher flow rate limit than vent pumps, to differentiate injectors a bit more.
	air_contents.volume = ATMOS_DEFAULT_VOLUME_PUMP + 500

	set_frequency(frequency)
	broadcast_status()
	// [SIERRA-ADD]
	if(use_power && !inoperable())
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)

/obj/machinery/atmospherics/unary/outlet_injector/power_change()
	. = ..()
	if(use_power && !inoperable())
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)

/obj/machinery/atmospherics/unary/outlet_injector/update_use_power(new_use_power)
	..()
	if(use_power && !inoperable())
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)

/obj/machinery/atmospherics/unary/outlet_injector/set_broken(new_state, cause)
	. = ..()
	if(. && !new_state && use_power && !inoperable())
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)
	// [/SIERRA-ADD]


/obj/machinery/atmospherics/unary/outlet_injector/Destroy()
	unregister_radio(src, frequency)
	. = ..()

/obj/machinery/atmospherics/unary/outlet_injector/on_update_icon()
	if (!node)
		update_use_power(POWER_USE_OFF)

	if(!is_powered())
		icon_state = "off"
	else
		icon_state = "[use_power ? "on" : "off"]"

/obj/machinery/atmospherics/unary/outlet_injector/update_underlays()
	if(..())
		underlays.Cut()
		var/turf/T = get_turf(src)
		if(!istype(T))
			return
		if(!T.is_plating() && node && node.level == ATOM_LEVEL_UNDER_TILE && istype(node, /obj/machinery/atmospherics/pipe))
			return
		else
			if(node)
				add_underlay(T, node, dir, node.icon_connect_type)
			else
				add_underlay(T,, dir)

/obj/machinery/atmospherics/unary/outlet_injector/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/atmospherics/unary/outlet_injector/Topic(href,href_list)
	if((. = ..())) return

	if(href_list["power"])
		update_use_power(!use_power)
		. = 1

	if(href_list["settag"])
		var/t = sanitizeSafe(input(usr, "Enter the ID tag for [src.name]", src.name, id), MAX_NAME_LEN)
		id = t
		radio_connection?.invalidate_receiver_index(RADIO_ATMOSIA) // [SIERRA-ADD]
		. = 1

	if(href_list["setfreq"])
		var/freq = input(usr, "Enter the Frequency for [src.name]. Decimal will automatically be inserted", src.name, frequency) as num|null
		set_frequency(freq)
		. = 1

	switch(href_list["set_flow_rate"])
		if ("max")
			volume_rate = air_contents.volume
			. = 1
		if ("set")
			var/new_rate = input(usr,"Enter maximum flow rate (0-[air_contents.volume]L/s)", src.name, src.volume_rate) as num
			src.volume_rate = clamp(new_rate, 0, air_contents.volume)
			. = 1

	if(.)
		src.update_icon()

/obj/machinery/atmospherics/unary/outlet_injector/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/atmospherics/unary/outlet_injector/Process()
	// [SIERRA-EDIT] - Skip parent build_network() when already networked, and unqueue when off/inoperable
	if(!network && node)
		build_network()

	last_power_draw = 0
	last_flow_rate = 0

	if((inoperable()) || !use_power)
		return PROCESS_KILL
	// [/SIERRA-EDIT]

	var/power_draw = -1
	var/datum/gas_mixture/environment = loc.return_air()

	if(environment && air_contents.temperature > 0)
		var/transfer_moles = (volume_rate/air_contents.volume)*air_contents.total_moles //apply flow rate limit
		power_draw = pump_gas(src, air_contents, environment, transfer_moles, power_rating)

	if (power_draw >= 0)
		last_power_draw = power_draw
		use_power_oneoff(power_draw)

		if(network)
			network.update = 1

	return 1

// This proc seems to only exist for compatibility
/obj/machinery/atmospherics/unary/outlet_injector/proc/inject()
	set waitfor = 0

	if(injecting || (!is_powered()))
		return 0

	var/datum/gas_mixture/environment = loc.return_air()
	if (!environment)
		return 0

	injecting = 1

	if(air_contents.temperature > 0)
		var/power_used = pump_gas(src, air_contents, environment, air_contents.total_moles, power_rating)
		use_power_oneoff(power_used)

		if(network)
			network.update = 1

	flick("inject", src)

/obj/machinery/atmospherics/unary/outlet_injector/proc/set_frequency(new_frequency)
	radio_controller.remove_object(src, frequency)
	frequency = new_frequency
	if(frequency)
		radio_connection = radio_controller.add_object(src, frequency, RADIO_ATMOSIA)

// [SIERRA-ADD]
/obj/machinery/atmospherics/unary/outlet_injector/set_variable_value(varname, value)
	. = ..()
	if(varname == "id")
		radio_connection?.invalidate_receiver_index(RADIO_ATMOSIA)
// [/SIERRA-ADD]

/obj/machinery/atmospherics/unary/outlet_injector/proc/broadcast_status()
	if(!radio_connection)
		return 0

	var/datum/signal/signal = new
	signal.transmission_method = 1 //radio signal
	signal.source = src

	signal.data = list(
		"tag" = id,
		"device" = "AO",
		"power" = use_power,
		"volume_rate" = volume_rate,
		"sigtype" = "status"
	 )

	radio_connection.post_signal(src, signal)

	return 1

/obj/machinery/atmospherics/unary/outlet_injector/receive_signal(datum/signal/signal)
	if(!signal.data["tag"] || signal.data["tag"] != id || signal.data["sigtype"]!="command")
		return 0

	if(signal.data["power"])
		update_use_power(sanitize_integer(text2num(signal.data["power"]), POWER_USE_OFF, POWER_USE_ACTIVE, use_power))
		queue_icon_update()

	if(signal.data["power_toggle"] || signal.data["command"] == "valve_toggle") // some atmos buttons use "valve_toggle" as a command
		update_use_power(!use_power)
		queue_icon_update()

	if(signal.data["inject"])
		inject()
		return

	if(signal.data["set_volume_rate"])
		var/number = text2num(signal.data["set_volume_rate"])
		volume_rate = clamp(number, 0, air_contents.volume)

	if(signal.data["status"])
		addtimer(new Callback(src, PROC_REF(broadcast_status)), 2, TIMER_UNIQUE)
		return

	addtimer(new Callback(src, PROC_REF(broadcast_status)), 2, TIMER_UNIQUE)

/obj/machinery/atmospherics/unary/outlet_injector/hide(i)
	update_underlays()

/obj/machinery/atmospherics/unary/outlet_injector/use_tool(obj/item/O, mob/living/user, list/click_params)
	if(isWrench(O))
		new /obj/item/pipe(loc, src)
		qdel(src)
		return TRUE

	return ..()

/obj/machinery/atmospherics/unary/outlet_injector/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/atmospherics/unary/outlet_injector/tgui_status(mob/user, datum/tgui_state/state)
	if(inoperable())
		return STATUS_CLOSE
	return min(..(), CanUseTopic(user))

/obj/machinery/atmospherics/unary/outlet_injector/tgui_interact(mob/user, datum/tgui/ui)
	if(inoperable())
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "OutletInjector", name)
		ui.open()

/obj/machinery/atmospherics/unary/outlet_injector/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return list(
		"on" = !!use_power,
		"id" = id || "",
		"frequency" = frequency,
		"flow_rate" = round(volume_rate, 0.1),
		"max_flow_rate" = air_contents.volume,
		"last_flow_rate" = round(last_flow_rate, 0.1),
	)

/obj/machinery/atmospherics/unary/outlet_injector/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	switch(action)
		if("power")
			update_use_power(!use_power)
		if("set_flow_rate")
			var/raw = params["value"]
			if(raw == "max")
				volume_rate = air_contents.volume
			else if(raw == "min")
				volume_rate = 0
			else
				var/new_rate = istext(raw) ? text2num(raw) : raw
				if(!isnum(new_rate))
					return FALSE
				volume_rate = clamp(new_rate, 0, air_contents.volume)
		if("set_tag")
			var/raw = params["value"]
			if(!istext(raw))
				return FALSE
			id = sanitizeSafe(raw, MAX_NAME_LEN)
			radio_connection?.invalidate_receiver_index(RADIO_ATMOSIA)
		if("set_frequency")
			var/raw = istext(params["value"]) ? text2num(params["value"]) : params["value"]
			if(!isnum(raw))
				return FALSE
			set_frequency(clamp(round(raw), 1200, 1600))
		else
			return FALSE
	update_icon()
	add_fingerprint(ui.user)
	return TRUE
