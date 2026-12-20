#define TGUI_REGULATE_NONE 0
#define TGUI_REGULATE_INPUT 1
#define TGUI_REGULATE_OUTPUT 2

/obj/machinery/atmospherics/binary/passive_gate/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/atmospherics/binary/passive_gate/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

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
