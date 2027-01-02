// [SIERRA-ADD]
#define TRANSMITTER_TICK_HEARTBEAT (30 SECONDS)
#define TRANSMITTER_TICK_HEARTBEAT_JITTER (10 SECONDS)
// [/SIERRA-ADD]

/obj/item/stock_parts/radio/transmitter
	name = "radio transmitter"
	desc = "A radio transmitter designed for use with machines."
	icon_state = "subspace_transmitter"
	registers_as_listener = FALSE // [SIERRA-ADD]
	var/range = 60  // Limits transmit range
	var/latency = 2 // Delay between event and transmission; doesn't apply to transmit on tick
	var/buffer

/obj/item/stock_parts/radio/transmitter/proc/queue_transmit(list/data)
	if(!length(data))
		return
	if(!buffer)
		buffer = data
		addtimer(new Callback(src, PROC_REF(transmit)), latency)
	else
		buffer |= data

/obj/item/stock_parts/radio/transmitter/proc/transmit()
	if(!LAZYLEN(buffer))
		return
	// [SIERRA-ADD] - Re-acquire frequency datum if it was pruned while no listeners were attached.
	if(!radio || QDELETED(radio) || radio.frequency != frequency)
		radio = frequency ? radio_controller.return_frequency(frequency) : null
	if(!radio)
		buffer = null
		return
	// [/SIERRA-ADD]
	var/datum/signal/signal = new()
	signal.source = src
	signal.transmission_method = TRANSMISSION_RADIO
	signal.encryption = encryption
	signal.data = buffer
	signal.data["tag"] = id_tag
	radio.post_signal(src, signal, filter, range)
	buffer = null

// Standard variant can either transmit on var change or transmit every tick. Latter is not encouraged for premade variants.
/obj/item/stock_parts/radio/transmitter/basic
	multitool_extension = /datum/extension/interactive/multitool/radio/transmitter
	var/list/transmit_on_change
	var/list/transmit_on_tick
	// [SIERRA-ADD]
	var/last_tick_signature
	var/next_tick_heartbeat = 0
	var/last_air_vol
	var/last_air_temp
	var/last_air_moles
	var/list/last_air_gas
	// [/SIERRA-ADD]

/obj/item/stock_parts/radio/transmitter/basic/proc/var_changed(singleton/public_access/public_variable/variable, obj/machinery/machine, old_value, new_value)
	var/list/L = list()
	for(var/thing in transmit_on_change)
		if(transmit_on_change[thing] == variable)
			L[thing] = new_value
	queue_transmit(L)

/obj/item/stock_parts/radio/transmitter/basic/on_install(obj/machinery/machine)
	..()
	reset_tick_cache() // [SIERRA-ADD]
	sanitize_events(machine, transmit_on_change)
	sanitize_events(machine, transmit_on_tick)
	if(LAZYLEN(transmit_on_tick))
		start_processing(machine)
	for(var/thing in transmit_on_change)
		var/singleton/public_access/public_variable/variable = transmit_on_change[thing]
		variable.register_listener(src, machine, PROC_REF(var_changed))

/obj/item/stock_parts/radio/transmitter/basic/on_uninstall(obj/machinery/machine)
	reset_tick_cache() // [SIERRA-ADD]
	for(var/thing in transmit_on_change)
		var/singleton/public_access/public_variable/variable = transmit_on_change[thing]
		variable.unregister_listener(src, machine)
	..()

/obj/item/stock_parts/radio/transmitter/basic/Destroy()
	last_tick_signature = null // [SIERRA-ADD]
	last_air_gas = null // [SIERRA-ADD]
	if(istype(loc, /obj/machinery))
		for(var/thing in transmit_on_change)
			var/singleton/public_access/public_variable/variable = transmit_on_change[thing]
			variable.unregister_listener(src, loc)
	. = ..()

// [SIERRA-ADD]
/obj/item/stock_parts/radio/transmitter/basic/proc/reset_tick_cache()
	last_tick_signature = null
	next_tick_heartbeat = 0
	last_air_vol = null
	last_air_temp = null
	last_air_moles = null
	last_air_gas = null

/obj/item/stock_parts/radio/transmitter/basic/set_id_tag(new_tag, reconnect = TRUE)
	reset_tick_cache()
	return ..()

/obj/item/stock_parts/radio/transmitter/basic/set_frequency(new_frequency, new_filter)
	reset_tick_cache()
	return ..()

/obj/item/stock_parts/radio/transmitter/basic/set_variable_value(varname, value)
	. = ..()
	if(varname == "id_tag" || varname == "frequency" || varname == "filter" || varname == "encryption" || varname == "transmit_on_tick")
		reset_tick_cache()
// [/SIERRA-ADD]

/obj/item/stock_parts/radio/transmitter/basic/machine_process(obj/machinery/machine)
	// [SIERRA-EDIT] - Skip empty configs and skip json_encode when raw values are unchanged before heartbeat.
	if(!LAZYLEN(transmit_on_tick))
		return PROCESS_KILL
	if(world.time < next_tick_heartbeat && !isnull(last_tick_signature) && istype(machine, /obj/machinery/air_sensor))
		var/obj/machinery/air_sensor/sensor = machine
		var/datum/gas_mixture/air = sensor.get_readonly_air()
		if(air && air.volume == last_air_vol && air.temperature == last_air_temp && air.total_moles == last_air_moles && length(air.gas) == length(last_air_gas))
			var/same = TRUE
			var/list/current_gas = air.gas
			for(var/g in current_gas)
				if(current_gas[g] != last_air_gas[g])
					same = FALSE
					break
			if(same)
				return
	var/list/L = list()
	for(var/thing in transmit_on_tick)
		var/singleton/public_access/public_variable/variable = transmit_on_tick[thing]
		L[thing] = variable.access_var(machine)
	if(istype(machine, /obj/machinery/air_sensor))
		var/obj/machinery/air_sensor/sensor = machine
		var/datum/gas_mixture/air = sensor.get_readonly_air()
		if(air)
			last_air_vol = air.volume
			last_air_temp = air.temperature
			last_air_moles = air.total_moles
			last_air_gas = length(air.gas) ? air.gas.Copy() : null
		else
			last_air_vol = null
			last_air_gas = null
	var/signature = json_encode(L)
	if(signature == last_tick_signature && world.time < next_tick_heartbeat)
		return
	last_tick_signature = signature
	next_tick_heartbeat = world.time + TRANSMITTER_TICK_HEARTBEAT + rand(0, TRANSMITTER_TICK_HEARTBEAT_JITTER)
	queue_transmit(L)
	// [/SIERRA-EDIT]

// This is a variant that waits for an event (a public var set), and then transmits everything in the list.

/obj/item/stock_parts/radio/transmitter/on_event
	multitool_extension = /datum/extension/interactive/multitool/radio/event_transmitter
	var/singleton/public_access/public_variable/event
	var/list/transmit_on_event

/obj/item/stock_parts/radio/transmitter/on_event/is_valid_event(obj/machinery/machine, singleton/public_access/variable)
	if(istype(variable, /singleton/public_access/public_method))
		return LAZYACCESS(machine.public_methods, variable.type)
	return ..()

/obj/item/stock_parts/radio/transmitter/on_event/on_install(obj/machinery/machine)
	..()
	sanitize_events(machine, transmit_on_event)
	if(!is_valid_event(machine, event))
		event = null
	if(event)
		event.register_listener(src, machine, PROC_REF(trigger_event))

/obj/item/stock_parts/radio/transmitter/on_event/on_uninstall(obj/machinery/machine)
	if(event)
		event.unregister_listener(src, machine)
	..()

/obj/item/stock_parts/radio/transmitter/on_event/Destroy()
	if(event && istype(loc, /obj/machinery))
		event.unregister_listener(src, loc)
	. = ..()

/obj/item/stock_parts/radio/transmitter/on_event/proc/trigger_event(singleton/public_access/public_variable/variable, obj/machinery/machine, old_value, new_value)
	var/list/dat = list()
	for(var/thing in transmit_on_event)
		var/singleton/public_access/public_variable/check_variable = transmit_on_event[thing]
		dat[thing] = check_variable.access_var(machine)
	queue_transmit(dat)

/obj/item/stock_parts/radio/transmitter/basic/buildable
	part_flags = PART_FLAG_HAND_REMOVE
	name = "basic radio transmitter"
	desc = "A stock radio transmitter machine component. Can transmit updates regularly or on change."
	color = COLOR_RED
	matter = list(MATERIAL_STEEL = 400)

/obj/item/stock_parts/radio/transmitter/on_event/buildable
	part_flags = PART_FLAG_HAND_REMOVE
	name = "event radio transmitter"
	desc = "A radio transmitter machine component which transmits when activated by an event."
	color = COLOR_ORANGE
	matter = list(MATERIAL_STEEL = 400)

// [SIERRA-ADD]
#undef TRANSMITTER_TICK_HEARTBEAT
#undef TRANSMITTER_TICK_HEARTBEAT_JITTER
// [/SIERRA-ADD]
