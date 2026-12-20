#define TGUI_OXYGEN_PUMP_DEFAULT_PRESSURE ONE_ATMOSPHERE
#define TGUI_OXYGEN_PUMP_MAX_PRESSURE (3 * ONE_ATMOSPHERE)

/obj/machinery/oxygen_pump/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/oxygen_pump/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/oxygen_pump/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/obj/machinery/oxygen_pump/tgui_status(mob/user, datum/tgui_state/state)
	return min(..(), CanUseTopic(user))

/obj/machinery/oxygen_pump/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "EmergencyOxygenPump", name)
		ui.open()

/obj/machinery/oxygen_pump/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	if(!tank)
		return list(
			"tank_installed" = FALSE,
			"tank_pressure" = 0,
			"release_pressure" = 0,
			"default_release_pressure" = round(TGUI_OXYGEN_PUMP_DEFAULT_PRESSURE),
			"max_release_pressure" = round(TGUI_OXYGEN_PUMP_MAX_PRESSURE),
			"mask_connected" = !!breather,
		)
	return list(
		"tank_installed" = TRUE,
		"tank_pressure" = round(tank.air_contents?.return_pressure() || 0),
		"release_pressure" = round(tank.distribute_pressure || 0),
		"default_release_pressure" = round(TGUI_OXYGEN_PUMP_DEFAULT_PRESSURE),
		"max_release_pressure" = round(TGUI_OXYGEN_PUMP_MAX_PRESSURE),
		"mask_connected" = !!breather,
	)

/obj/machinery/oxygen_pump/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(action != "pressure" || !tank)
		return FALSE
	var/raw = params["value"]
	if(raw == "reset")
		tank.distribute_pressure = TGUI_OXYGEN_PUMP_DEFAULT_PRESSURE
	else if(raw == "max")
		tank.distribute_pressure = TGUI_OXYGEN_PUMP_MAX_PRESSURE
	else
		var/new_pressure = istext(raw) ? text2num(raw) : raw
		if(!isnum(new_pressure))
			return FALSE
		tank.distribute_pressure = new_pressure
	tank.distribute_pressure = clamp(round(tank.distribute_pressure), 0, TGUI_OXYGEN_PUMP_MAX_PRESSURE)
	add_fingerprint(ui.user)
	return TRUE

#undef TGUI_OXYGEN_PUMP_DEFAULT_PRESSURE
#undef TGUI_OXYGEN_PUMP_MAX_PRESSURE
