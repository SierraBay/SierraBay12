/obj/machinery/atmospherics/unary/freezer/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/atmospherics/unary/freezer/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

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
