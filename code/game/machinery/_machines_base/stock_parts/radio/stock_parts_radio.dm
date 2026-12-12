/obj/item/stock_parts/radio
	part_flags = PART_FLAG_QDEL
	var/datum/radio_frequency/radio
	var/frequency
	var/id_tag
	var/filter
	var/encryption
	var/multitool_extension
	var/registers_as_listener = TRUE // [SIERRA-ADD] - Transmitters publish signals without listening.

/obj/item/stock_parts/radio/Initialize()
	if(frequency)
		set_frequency(frequency, filter)
	if(multitool_extension)
		set_extension(src, multitool_extension)
	. = ..()

/obj/item/stock_parts/radio/on_install(obj/machinery/machine)
	..()
	if(!id_tag)
		set_id_tag(machine.id_tag, reconnect = FALSE) // [SIERRA-EDIT]

/obj/item/stock_parts/radio/proc/set_id_tag(new_tag, reconnect = TRUE) // [SIERRA-EDIT]
	id_tag = new_tag
	// [SIERRA-EDIT]
	// The configured filter may differ from the current subscription after a VV edit.
	if(registers_as_listener)
		radio?.invalidate_receiver_index()
	if(reconnect)
		set_frequency(frequency, filter)

/obj/item/stock_parts/radio/set_variable_value(varname, value)
	if(varname == "id_tag")
		set_id_tag(value, reconnect = FALSE)
		return
	return ..()
// [/SIERRA-EDIT]

/obj/item/stock_parts/radio/proc/set_frequency(new_frequency, new_filter)
	// [SIERRA-EDIT]
	if(registers_as_listener)
		radio_controller.remove_object(src, frequency)
	frequency = new_frequency
	filter = new_filter
	if(!frequency)
		radio = null
		return
	if(registers_as_listener)
		radio = radio_controller.add_object(src, frequency, filter)
	else
		radio = radio_controller.return_frequency(frequency)
	// [/SIERRA-EDIT]

/obj/item/stock_parts/radio/Destroy()
	// [SIERRA-EDIT]
	if(registers_as_listener && frequency)
		radio_controller.remove_object(src, frequency)
	radio = null
	// [/SIERRA-EDIT]
	. = ..()

/obj/item/stock_parts/radio/proc/sanitize_events(obj/machinery/machine, list/events)
	for(var/thing in events)
		if(!is_valid_event(machine, events[thing]))
			LAZYREMOVE(events, thing)

/obj/item/stock_parts/radio/proc/is_valid_event(obj/machinery/machine, singleton/public_access/variable)
	return istype(variable) && LAZYACCESS(machine.public_variables, variable.type)
