//TODO: Put this under a common parent type with heaters to cut down on the copypasta
#define FREEZER_PERF_MULT 2.5

/obj/machinery/atmospherics/unary/freezer
	name = "gas cooling system"
	desc = "Cools gas when connected to a pipe network."
	icon = 'icons/obj/atmospherics/temperature_machines.dmi'
	icon_state = "freezer"
	density = TRUE
	anchored = TRUE
	use_power = POWER_USE_OFF
	idle_power_usage = 5			// 5 Watts for thermostat related circuitry
	base_type = /obj/machinery/atmospherics/unary/freezer
	construct_state = /singleton/machine_construction/default/panel_closed
	uncreated_component_parts = null
	stat_immune = 0
	layer = STRUCTURE_LAYER

	machine_name = "gas cooling system"
	machine_desc = "While active, this machine cools the gas in a connected pipeline to lower temperatures. Gas pressure decreases with chilling, allowing it to be compressed more easily."

	var/heatsink_temperature = T20C	// The constant temperature reservoir into which the freezer pumps heat. Probably the hull of the station or something.
	var/internal_volume = 600		// L

	var/max_power_rating = 20000	// Power rating when the usage is turned up to 100
	var/power_setting = 100

	var/set_temperature = T20C		// Thermostat
	var/cooling = 0
	init_flags = FLAGS_OFF // [SIERRA-ADD] - Only process while powered on

/obj/machinery/atmospherics/unary/freezer/atmos_init()
	..()
	if(node)
		return

	var/node_connect = dir

	for(var/obj/machinery/atmospherics/target in get_step(src, node_connect))
		if(target.initialize_directions & get_dir(target, src))
			node = target
			break

	//copied from pipe construction code since heaters/freezers don't use fittings and weren't doing this check - this all really really needs to be refactored someday.
	//check that there are no incompatible pipes/machinery in our own location
	for(var/obj/machinery/atmospherics/M in src.loc)
		if(M != src && (M.initialize_directions & node_connect) && M.check_connect_types(M,src))	// matches at least one direction on either type of pipe & same connection type
			node = null
			break

	update_icon()
	if(use_power && !inoperable()) // [SIERRA-ADD]
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)

/obj/machinery/atmospherics/unary/freezer/on_update_icon()
	ClearOverlays()
	if(panel_open)
		AddOverlays("[icon_state]_panel")
	if(is_powered())
		AddOverlays(emissive_appearance(icon, "[icon_state]_lights"))
		AddOverlays("[icon_state]_lights")
		if(node)
			if(use_power && cooling)
				AddOverlays(emissive_appearance(icon, "[icon_state]_lights_working"))
				AddOverlays("[icon_state]_lights_working")
			else
				AddOverlays(emissive_appearance(icon, "[icon_state]_lights_standby"))
				AddOverlays("[icon_state]_lights_standby")

/obj/machinery/atmospherics/unary/freezer/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/atmospherics/unary/freezer/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/atmospherics/unary/freezer/Topic(href, href_list)
	if(..())
		return 1
	if(href_list["toggleStatus"])
		update_use_power(!use_power)
		update_icon()
	if(href_list["temp"])
		var/amount = text2num(href_list["temp"])
		if(amount > 0)
			set_temperature = min(set_temperature + amount, 1000)
		else
			set_temperature = max(set_temperature + amount, 0)
	if(href_list["setPower"]) //setting power to 0 is redundant anyways
		var/new_setting = clamp(text2num(href_list["setPower"]), 0, 100)
		set_power_level(new_setting)

	add_fingerprint(usr)

/obj/machinery/atmospherics/unary/freezer/Process()
	// [SIERRA-EDIT] - Skip parent build_network() when networked, sleep when off, update icon only on state transitions.
	if(!network && node)
		build_network()

	if(inoperable() || !use_power)
		if(cooling)
			cooling = 0
			update_icon()
		return PROCESS_KILL

	var/was_cooling = cooling
	if(network && air_contents.temperature > set_temperature)
		cooling = 1

		var/heat_transfer = max( -air_contents.get_thermal_energy_change(set_temperature - 5), 0 )

		//Assume the heat is being pumped into the hull which is fixed at heatsink_temperature
		//not /really/ proper thermodynamics but whatever
		var/cop = FREEZER_PERF_MULT * air_contents.temperature/heatsink_temperature	//heatpump coefficient of performance from thermodynamics -> power used = heat_transfer/cop
		heat_transfer = min(heat_transfer, cop * power_rating)	//limit heat transfer by available power

		var/removed = -air_contents.add_thermal_energy(-heat_transfer)		//remove the heat
		if(debug)
			visible_message("[src]: Removing [removed] W.")

		use_power_oneoff(power_rating)

		network.update = 1
	else
		cooling = 0

	if(cooling != was_cooling)
		update_icon()

/obj/machinery/atmospherics/unary/freezer/power_change()
	. = ..()
	if(use_power && !inoperable())
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)

/obj/machinery/atmospherics/unary/freezer/set_broken(new_state, cause)
	. = ..()
	if(. && !new_state && use_power && !inoperable())
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)

/obj/machinery/atmospherics/unary/freezer/update_use_power(new_use_power)
	. = ..()
	if(power_init_complete && new_use_power && !inoperable())
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)
	// [/SIERRA-EDIT]

//upgrading parts
/obj/machinery/atmospherics/unary/freezer/RefreshParts()
	..()
	var/cap_rating = clamp(total_component_rating_of_type(/obj/item/stock_parts/capacitor), 0, 20)
	var/manip_rating = clamp(total_component_rating_of_type(/obj/item/stock_parts/manipulator), 1, 10)
	var/bin_rating = clamp(total_component_rating_of_type(/obj/item/stock_parts/matter_bin), 0, 10)

	power_rating = initial(power_rating) * cap_rating / 2			//more powerful
	heatsink_temperature = initial(heatsink_temperature) / ((manip_rating + bin_rating) / 2)	//more efficient
	air_contents.volume = max(initial(internal_volume) - 200, 0) + 200 * bin_rating
	set_power_level(power_setting)

/obj/machinery/atmospherics/unary/freezer/proc/set_power_level(new_power_setting)
	power_setting = new_power_setting
	power_rating = max_power_rating * (power_setting/100)

/obj/machinery/atmospherics/unary/freezer/examine(mob/user)
	. = ..()
	if(panel_open)
		to_chat(user, "The maintenance hatch is open.")

/obj/machinery/atmospherics/unary/freezer/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/atmospherics/unary/freezer/tgui_status(mob/user, datum/tgui_state/state)
	return min(..(), CanUseTopic(user))

/obj/machinery/atmospherics/unary/freezer/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "GasFreezer", "Gas Cooling System")
		ui.open()

/obj/machinery/atmospherics/unary/freezer/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/temp_class = "good"
	if(air_contents.temperature > (T0C - 20))
		temp_class = "bad"
	else if(air_contents.temperature > (T0C - 100))
		temp_class = "average"
	return list(
		"on" = !!use_power,
		"cooling" = !!cooling,
		"pressure" = round(air_contents.return_pressure()),
		"temperature" = round(air_contents.temperature),
		"temperature_class" = temp_class,
		"target" = round(set_temperature),
		"minimum" = 0,
		"maximum" = round(T20C + 500),
		"power" = power_setting,
	)

/obj/machinery/atmospherics/unary/freezer/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/value = params["value"]
	switch(action)
		if("set_power")
			if(!(value in list(0, 1)))
				return FALSE
			update_use_power(value ? POWER_USE_IDLE : POWER_USE_OFF)
		if("power_level")
			if(!(value in list(20, 40, 60, 80, 100)))
				return FALSE
			set_power_level(value)
		if("target")
			var/target_temp = istext(value) ? text2num(value) : value
			if(!isnum(target_temp))
				return FALSE
			set_temperature = clamp(round(target_temp), 0, round(T20C + 500))
		else
			return FALSE
	update_icon()
	add_fingerprint(ui.user)
	return TRUE
