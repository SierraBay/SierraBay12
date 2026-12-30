// [SIERRA-ADD]
#define CONTROLLER_ICON_ON FLAG_01
#define CONTROLLER_ICON_ACTIVE FLAG_02
#define CONTROLLER_ICON_OVERRIDE FLAG_03
#define CONTROLLER_ICON_DRAIN FLAG_04
#define CONTROLLER_ICON_FILL FLAG_05
// [/SIERRA-ADD]

/obj/machinery/embedded_controller
	name = "Embedded Controller"
	anchored = TRUE
	idle_power_usage = 10
	var/datum/computer/file/embedded_program/program	//the currently executing program
	var/on = 1

/obj/machinery/embedded_controller/Initialize()
	if(program)
		program = new program(src)
	return ..()

/obj/machinery/embedded_controller/Destroy()
	if(istype(program))
		qdel(program) // the program will clear the ref in its Destroy
	return ..()

/obj/machinery/embedded_controller/proc/post_signal(datum/signal/signal, comm_line)
	return 0

/obj/machinery/embedded_controller/receive_signal(datum/signal/signal, receive_method, receive_param)
	if(!signal || signal.encryption) return

	if(program)
		program.receive_signal(signal, receive_method, receive_param)
		update_processing() // [SIERRA-ADD]
			//spawn(5) program.process() //no, program.process sends some signals and machines respond and we here again and we lag -rastaf0

/obj/machinery/embedded_controller/Topic(href, href_list)
	if(..())
		return
	if(usr)
		usr.set_machine(src)
	if(program)
		. = program.receive_user_command(href_list["command"]) // Any further sanitization should be done in here.
		update_processing() // [SIERRA-ADD]

// [SIERRA-ADD]
/obj/machinery/embedded_controller/proc/update_processing()
	update_program_icon()
	if(on && program && !program.is_idle())
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)

/obj/machinery/embedded_controller/power_change()
	. = ..()
	update_processing()

/obj/machinery/embedded_controller/set_variable_value(varname, value)
	. = ..()
	if(varname == "on" || varname == "program")
		update_processing()
// [/SIERRA-ADD]

/obj/machinery/embedded_controller/Process()
	// [SIERRA-EDIT] - Sleep once the embedded program reaches an idle state.
	if(program)
		program.process()

	update_program_icon()
	if(!on || !program || program.is_idle())
		return PROCESS_KILL
	// [/SIERRA-EDIT]

// [SIERRA-ADD]
/obj/machinery/embedded_controller/proc/update_program_icon()
	update_icon()
// [/SIERRA-ADD]

/obj/machinery/embedded_controller/interface_interact(mob/user)
	ui_interact(user)
	return TRUE

/obj/machinery/embedded_controller/radio
	icon = 'icons/obj/doors/airlock_machines.dmi'
	icon_state = "airlock_control_off"
	power_channel = ENVIRON
	density = FALSE
	unacidable = TRUE
	var/frequency = 1379
	var/radio_filter = null
	var/datum/radio_frequency/radio_connection
	var/last_overlay_key // [SIERRA-ADD] - Last rendered program icon flags.

/obj/machinery/embedded_controller/radio/Initialize()
	set_frequency(frequency)
	. = ..()

/obj/machinery/embedded_controller/radio/Destroy()
	if(radio_controller)
		radio_controller.remove_object(src,frequency)
	..()

// [SIERRA-ADD]
/obj/machinery/embedded_controller/radio/proc/program_icon_flags()
	if(!on || !istype(program))
		return 0

	. = CONTROLLER_ICON_ON
	if(program.memory["processing"])
		. |= CONTROLLER_ICON_ACTIVE

	var/datum/computer/file/embedded_program/docking/airlock/docking_program = program
	var/datum/computer/file/embedded_program/airlock/airlock_program = program
	if(istype(docking_program))
		if(docking_program.override_enabled)
			. |= CONTROLLER_ICON_OVERRIDE
		airlock_program = docking_program.airlock_program

	if(istype(airlock_program) && airlock_program.memory["processing"])
		var/pump_state = airlock_program.memory["pump_status"]
		if(pump_state)
			. |= pump_state == "siphon" ? CONTROLLER_ICON_DRAIN : CONTROLLER_ICON_FILL

/obj/machinery/embedded_controller/radio/update_program_icon()
	if(program_icon_flags() != last_overlay_key)
		update_icon()
// [/SIERRA-ADD]

/obj/machinery/embedded_controller/radio/on_update_icon()
	// [SIERRA-EDIT] - Map program state to the indicators rendered by the controller.
	var/icon_flags = program_icon_flags()
	if(icon_flags == last_overlay_key)
		return
	last_overlay_key = icon_flags
	ClearOverlays()
	if(!(icon_flags & CONTROLLER_ICON_ON))
		return
	if(icon_flags & CONTROLLER_ICON_ACTIVE)
		AddOverlays(image(icon, "indicator_active"))
	else
		AddOverlays(image(icon, "screen_standby"))
		AddOverlays(image(icon, "indicator_done"))
	if(icon_flags & CONTROLLER_ICON_OVERRIDE)
		AddOverlays(image(icon, "indicator_forced"))
	if(icon_flags & CONTROLLER_ICON_DRAIN)
		AddOverlays(image(icon, "screen_drain"))
	else if(icon_flags & CONTROLLER_ICON_FILL)
		AddOverlays(image(icon, "screen_fill"))
	// [/SIERRA-EDIT]

/obj/machinery/embedded_controller/radio/post_signal(datum/signal/signal, radio_filter = null)
	signal.transmission_method = TRANSMISSION_RADIO
	if(radio_connection)
		return radio_connection.post_signal(src, signal, radio_filter, AIRLOCK_CONTROL_RANGE)
	else
		qdel(signal)

/obj/machinery/embedded_controller/radio/proc/set_frequency(new_frequency)
	radio_controller.remove_object(src, frequency)
	frequency = new_frequency
	radio_connection = radio_controller.add_object(src, frequency, radio_filter)

#undef CONTROLLER_ICON_ON
#undef CONTROLLER_ICON_ACTIVE
#undef CONTROLLER_ICON_OVERRIDE
#undef CONTROLLER_ICON_DRAIN
#undef CONTROLLER_ICON_FILL
