/obj/machinery/firealarm/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/firealarm/interact(mob/user)
	tgui_interact(user)

/obj/machinery/firealarm/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "FireAlarm", name)
		ui.open()

/obj/machinery/firealarm/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	var/area/alarm_area = get_area(src)
	var/singleton/security_state/security_state = GET_SINGLETON(GLOB.using_map.security_state)

	data["alarm"] = !!alarm_area?.fire
	data["security_level"] = security_state?.current_security_level?.name || "Unknown"
	data["timing"] = !!timing
	data["time"] = max(round(time), 0)
	data["detecting"] = !!detecting
	data["working"] = !!working
	return data

/obj/machinery/firealarm/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("reset")
			reset()
			return TRUE
		if("alarm")
			alarm()
			return TRUE
		if("toggle_time")
			timing = !timing
			if(timing)
				last_process = world.timeofday
				START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)
			else
				STOP_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)
			return TRUE
		if("adjust_time")
			var/delta = text2num(params["delta"])
			if(isnull(delta))
				return FALSE
			time = clamp(round(time + delta), 0, 120)
			return TRUE

#define AALARM_LOCAL_MODE_SCRUBBING 1
#define AALARM_LOCAL_MODE_REPLACEMENT 2
#define AALARM_LOCAL_MODE_PANIC 3
#define AALARM_LOCAL_MODE_CYCLE 4
#define AALARM_LOCAL_MODE_FILL 5
#define AALARM_LOCAL_MODE_OFF 6

#define AALARM_LOCAL_RCON_NO 1
#define AALARM_LOCAL_RCON_AUTO 2
#define AALARM_LOCAL_RCON_YES 3

#define AALARM_LOCAL_MAX_TEMP 90
#define AALARM_LOCAL_MIN_TEMP -40

/obj/machinery/alarm/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/alarm/tgui_status(mob/user, datum/tgui_state/state)
	if(!user?.client || !state)
		return STATUS_CLOSE
	if(buildstage != 2 || inoperable())
		return STATUS_CLOSE
	if(aidisabled && issilicon(user))
		to_chat(user, SPAN_WARNING("AI control for \the [src] interface has been disabled."))
		return STATUS_CLOSE
	. = state.can_use_topic(src, user)
	if(shorted)
		. = min(., STATUS_DISABLED)
	return .

/obj/machinery/alarm/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "AirAlarm", name)
		ui.open()

/obj/machinery/alarm/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	var/is_locked = locked && !issilicon(user) && !istype(state, /datum/tgui_state/air_alarm)
	data["locked"] = is_locked
	data["rcon"] = rcon_setting
	data["mode"] = mode

	var/turf/location = get_turf(src)
	var/datum/gas_mixture/environment = location ? location.return_air() : null
	var/total = environment ? environment.total_moles : 0
	var/list/environment_data = list()
	data["has_environment"] = !!total
	if(total)
		var/pressure = environment.return_pressure()
		environment_data += list(list(
			"name" = "Pressure",
			"value" = round(pressure, 0.1),
			"unit" = "kPa",
			"danger_level" = pressure_dangerlevel,
		))
		var/singleton/environment_data/env_info = GET_SINGLETON(environment_type)
		for(var/gas_id in env_info.important_gasses)
			environment_data += list(list(
				"name" = gas_data.name[gas_id],
				"value" = round(environment.gas[gas_id] / total * 100, 0.1),
				"unit" = "%",
				"danger_level" = env_info.dangerous_gasses[gas_id] ? co2_dangerlevel : oxygen_dangerlevel,
			))
		var/other_moles = 0
		for(var/g in trace_gas)
			other_moles += environment.gas[g]
		environment_data += list(list(
			"name" = "Other Gases",
			"value" = round(other_moles / total * 100, 0.1),
			"unit" = "%",
			"danger_level" = other_dangerlevel,
		))
		environment_data += list(list(
			"name" = "Temperature",
			"value" = round(environment.temperature - T0C, 0.1),
			"unit" = "°C ([round(environment.temperature, 0.1)] K)",
			"danger_level" = temperature_dangerlevel,
		))

	data["environment"] = environment_data
	data["total_danger"] = danger_level
	data["atmos_alarm"] = !!alarm_area?.atmosalm
	data["fire_alarm"] = !!alarm_area?.fire

	var/list/temp_tlv = TLV["temperature"]
	data["target_temperature"] = round(target_temperature - T0C, 0.1)
	data["min_temperature"] = temp_tlv ? max(round(temp_tlv[2] - T0C, 0.1), AALARM_LOCAL_MIN_TEMP) : AALARM_LOCAL_MIN_TEMP
	data["max_temperature"] = temp_tlv ? min(round(temp_tlv[3] - T0C, 0.1), AALARM_LOCAL_MAX_TEMP) : AALARM_LOCAL_MAX_TEMP

	if(!is_locked)
		var/list/vents = list()
		for(var/id_tag in alarm_area.air_vent_names)
			var/long_name = alarm_area.air_vent_names[id_tag]
			var/list/info = alarm_area.air_vent_info[id_tag]
			if(!info)
				continue
			vents += list(list(
				"id_tag" = id_tag,
				"long_name" = sanitize(long_name),
				"power" = !!info["power"],
				"checks" = info["checks"],
				"direction" = info["direction"],
				"external" = round(info["external"], 0.1),
			))
		data["vents"] = vents

		var/list/scrubbers = list()
		var/singleton/environment_data/env_info = GET_SINGLETON(environment_type)
		for(var/id_tag in alarm_area.air_scrub_names)
			var/long_name = alarm_area.air_scrub_names[id_tag]
			var/list/info = alarm_area.air_scrub_info[id_tag]
			if(!info)
				continue
			var/list/filters = list()
			for(var/gas_id in env_info.filter_gasses)
				filters += list(list(
					"name" = gas_data.name[gas_id],
					"id" = gas_id,
					"val" = (gas_id in info["scrubbing_gas"]),
				))
			scrubbers += list(list(
				"id_tag" = id_tag,
				"long_name" = sanitize(long_name),
				"power" = !!info["power"],
				"scrubbing" = info["scrubbing"],
				"panic" = !!info["panic"],
				"filters" = filters,
			))
		data["scrubbers"] = scrubbers

		data["modes"] = list(
			list("name" = "Filtering", "desc" = "Scrubs out contaminants", "mode" = AALARM_LOCAL_MODE_SCRUBBING, "danger" = FALSE),
			list("name" = "Replace Air", "desc" = "Siphons out air while replacing", "mode" = AALARM_LOCAL_MODE_REPLACEMENT, "danger" = FALSE),
			list("name" = "Panic Siphon", "desc" = "Siphons air out of the room", "mode" = AALARM_LOCAL_MODE_PANIC, "danger" = TRUE),
			list("name" = "Cycle", "desc" = "Siphons air before replacing", "mode" = AALARM_LOCAL_MODE_CYCLE, "danger" = TRUE),
			list("name" = "Fill", "desc" = "Shuts off scrubbers and opens vents", "mode" = AALARM_LOCAL_MODE_FILL, "danger" = FALSE),
			list("name" = "Off", "desc" = "Shuts off vents and scrubbers", "mode" = AALARM_LOCAL_MODE_OFF, "danger" = FALSE),
		)

		data["breach_pressure"] = breach_pressure
		var/list/thresholds = list()
		var/list/threshold_names = list(
			GAS_OXYGEN = "O2 (%)",
			GAS_CO2 = "CO2 (%)",
			"other" = "Other (%)",
			"pressure" = "Pressure (kPa)",
			"temperature" = "Temperature (K)",
		)
		for(var/env in threshold_names)
			var/list/selected = TLV[env]
			if(!selected)
				continue
			thresholds += list(list(
				"env" = env,
				"name" = threshold_names[env],
				"settings" = list(selected[1], selected[2], selected[3], selected[4]),
			))
		data["thresholds"] = thresholds

	return data

/obj/machinery/alarm/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("rcon")
			var/attempted_rcon = text2num(params["rcon"])
			if(attempted_rcon in list(AALARM_LOCAL_RCON_NO, AALARM_LOCAL_RCON_AUTO, AALARM_LOCAL_RCON_YES))
				rcon_setting = attempted_rcon
			return TRUE
		if("temperature")
			var/new_temp = text2num(params["value"])
			if(isnull(new_temp))
				return FALSE
			var/list/temp_tlv = TLV["temperature"]
			var/max_t = temp_tlv ? min(temp_tlv[3] - T0C, AALARM_LOCAL_MAX_TEMP) : AALARM_LOCAL_MAX_TEMP
			var/min_t = temp_tlv ? max(temp_tlv[2] - T0C, AALARM_LOCAL_MIN_TEMP) : AALARM_LOCAL_MIN_TEMP
			target_temperature = clamp(round(new_temp, 0.1), min_t, max_t) + T0C
			return TRUE

	if(locked && !issilicon(ui.user) && !istype(state, /datum/tgui_state/air_alarm))
		return FALSE

	switch(action)
		if("atmos_alarm")
			if(alarm_area.atmosalert(2, src))
				apply_danger_level(2)
			update_icon()
			return TRUE
		if("atmos_reset")
			if(alarm_area.atmosalert(0, src))
				apply_danger_level(0)
			update_icon()
			return TRUE
		if("mode")
			var/new_mode = text2num(params["mode"])
			if(new_mode in list(AALARM_LOCAL_MODE_SCRUBBING, AALARM_LOCAL_MODE_REPLACEMENT, AALARM_LOCAL_MODE_PANIC, AALARM_LOCAL_MODE_CYCLE, AALARM_LOCAL_MODE_FILL, AALARM_LOCAL_MODE_OFF))
				mode = new_mode
				apply_mode()
			return TRUE
		if("set_power", "set_checks", "panic_siphon")
			var/list/command = list()
			command[action] = text2num(params["val"])
			send_signal(params["id_tag"], command)
			return TRUE
		if("set_external_pressure")
			var/new_pressure = text2num(params["value"])
			if(isnull(new_pressure))
				return FALSE
			send_signal(params["id_tag"], list("set_external_pressure" = max(round(new_pressure, 0.1), 0)))
			return TRUE
		if("reset_external_pressure")
			send_signal(params["id_tag"], list("reset_external_pressure" = ONE_ATMOSPHERE))
			return TRUE
		if("set_scrubbing")
			send_signal(params["id_tag"], list("set_scrubbing" = params["scrub_mode"]))
			return TRUE
		if("set_scrub_gas")
			var/singleton/environment_data/env_info = GET_SINGLETON(environment_type)
			if(env_info && (params["gas_id"] in env_info.filter_gasses))
				send_signal(params["id_tag"], list("set_scrub_gas" = list(params["gas_id"] = text2num(params["val"]))))
			return TRUE
		if("set_breach")
			var/new_breach = text2num(params["value"])
			if(isnull(new_breach))
				return FALSE
			if(new_breach < 0)
				breach_pressure = -1.0
			else
				breach_pressure = min(round(new_breach, 0.01), 50 * ONE_ATMOSPHERE)
			return TRUE
		if("set_threshold")
			var/env = params["env"]
			var/threshold = text2num(params["var"])
			var/newval = text2num(params["value"])
			var/list/selected = TLV[env]
			if(!selected || isnull(threshold) || isnull(newval) || threshold < 1 || threshold > 4)
				return FALSE
			if(newval < 0)
				selected[threshold] = -1.0
			else if(env == "temperature")
				selected[threshold] = min(round(newval, 0.01), 5000)
			else if(env == "pressure")
				selected[threshold] = min(round(newval, 0.01), 50 * ONE_ATMOSPHERE)
			else
				selected[threshold] = min(round(newval, 0.01), 200)
			for(var/i in 1 to threshold - 1)
				if(selected[i] > selected[threshold])
					selected[i] = selected[threshold]
			for(var/i in threshold + 1 to 4)
				if(selected[i] < selected[threshold])
					selected[i] = selected[threshold]
			apply_mode()
			return TRUE

#undef AALARM_LOCAL_MODE_SCRUBBING
#undef AALARM_LOCAL_MODE_REPLACEMENT
#undef AALARM_LOCAL_MODE_PANIC
#undef AALARM_LOCAL_MODE_CYCLE
#undef AALARM_LOCAL_MODE_FILL
#undef AALARM_LOCAL_MODE_OFF
#undef AALARM_LOCAL_RCON_NO
#undef AALARM_LOCAL_RCON_AUTO
#undef AALARM_LOCAL_RCON_YES
#undef AALARM_LOCAL_MAX_TEMP
#undef AALARM_LOCAL_MIN_TEMP
