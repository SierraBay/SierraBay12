/datum/nano_module/program/supermatter_monitor/tgui_host(mob/user)
	return nano_host()

/datum/nano_module/program/supermatter_monitor/tgui_state(mob/user)
	return GLOB.tgui_default_state

/datum/nano_module/program/supermatter_monitor/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/supermatter_monitor/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosSupermatterMonitor", "Supermatter Monitoring")
		ui.open()

/datum/nano_module/program/supermatter_monitor/proc/get_shutdown_phase_data()
	if(!istype(active))
		return list("label" = "UNKNOWN", "color" = "default")
	if(active.shutdown_aborted)
		return list("label" = "ABORTING", "color" = "bad")
	if((active.cooldown_time + active.last_shutdown_time) > world.time)
		var/remaining = round((active.cooldown_time + active.last_shutdown_time - world.time) / 10, 0.1)
		return list("label" = "COOLING DOWN ([remaining]s)", "color" = "bad")
	switch(active.shutdown_phase)
		if(SHUTDOWN_PHASE_OFF)
			return list("label" = "READY", "color" = "good")
		if(SHUTDOWN_PHASE_ONE)
			return list("label" = "SHUTTING DOWN", "color" = "average")
		if(SHUTDOWN_PHASE_TWO)
			return list("label" = "STANDBY", "color" = "average")
	return list("label" = "UNKNOWN", "color" = "default")

/datum/nano_module/program/supermatter_monitor/proc/find_threshhold_entry(threshhold_name)
	if(!istype(active) || !istext(threshhold_name))
		return null
	for(var/list/entry as anything in active.threshholds)
		if(entry["name"] == threshhold_name)
			return entry
	return null

/datum/nano_module/program/supermatter_monitor/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/engine_skill = user.get_skill_value(SKILL_ENGINES)

	if(!islist(supermatters))
		refresh()

	if(istype(active))
		var/turf/T = get_turf(active)
		var/datum/gas_mixture/air = T?.return_air()
		if(!istype(air))
			active = null
			screen = SM_MONITOR_SCREEN_MAIN
		else
			var/ambient_pressure = air.return_pressure()
			var/epr = active.get_epr()
			var/list/phase_data = get_shutdown_phase_data()
			var/area/active_area = get_area(active)
			var/list/threshhold_rows = list()
			for(var/list/entry as anything in active.threshholds)
				threshhold_rows += list(list(
					"name" = entry["name"],
					"min_h" = entry["min_h"],
					"min_l" = entry["min_l"],
					"max_l" = entry["max_l"],
					"max_h" = entry["max_h"],
				))

			data["active"] = TRUE
			data["screen"] = (screen == SM_MONITOR_SCREEN_THRESHHOLDS) ? SM_MONITOR_SCREEN_THRESHHOLDS : SM_MONITOR_SCREEN_MAIN
			data["SM_area_name"] = active_area ? active_area.name : "Unknown"
			data["threshholds"] = threshhold_rows
			data["SM_integrity"] = min(process_data_output(engine_skill, active.get_integrity()), 100)
			data["SM_power"] = process_data_output(engine_skill, active.power)
			data["SM_power_label"] = get_threshhold_color(SUPERMATTER_DATA_EER, active.power)
			data["SM_ambienttemp"] = process_data_output(engine_skill, air.temperature)
			data["SM_ambienttemp_label"] = get_threshhold_color(SUPERMATTER_DATA_TEMPERATURE, air.temperature)
			data["SM_ambientpressure"] = process_data_output(engine_skill, ambient_pressure)
			data["SM_ambientpressure_label"] = get_threshhold_color(SUPERMATTER_DATA_PRESSURE, ambient_pressure)
			data["SM_EPR"] = process_data_output(engine_skill, epr)
			data["SM_EPR_label"] = get_threshhold_color(SUPERMATTER_DATA_EPR, epr)
			data["SM_shutdown_phase"] = phase_data["label"]
			data["SM_shutdown_phase_color"] = phase_data["color"]
			if(air.total_moles)
				data["SM_gas_O2"] = round(100 * air.gas[GAS_OXYGEN] / air.total_moles, 0.01)
				data["SM_gas_CO2"] = round(100 * air.gas[GAS_CO2] / air.total_moles, 0.01)
				data["SM_gas_N2"] = round(100 * air.gas[GAS_NITROGEN] / air.total_moles, 0.01)
				data["SM_gas_PH"] = round(100 * air.gas[GAS_PHORON] / air.total_moles, 0.01)
				data["SM_gas_N2O"] = round(100 * air.gas[GAS_N2O] / air.total_moles, 0.01)
				data["SM_gas_H2"] = round(100 * air.gas[GAS_HYDROGEN] / air.total_moles, 0.01)
			else
				data["SM_gas_O2"] = 0
				data["SM_gas_CO2"] = 0
				data["SM_gas_N2"] = 0
				data["SM_gas_PH"] = 0
				data["SM_gas_N2O"] = 0
				data["SM_gas_H2"] = 0
			data["supermatters"] = list()
			return data

	var/list/per_supermatter_data = list()
	for(var/obj/machinery/power/supermatter/supermatter as anything in supermatters)
		var/area/area = get_area(supermatter)
		if(!area)
			continue
		per_supermatter_data += list(list(
			"area_name" = area.name,
			"integrity" = min(process_data_output(engine_skill, supermatter.get_integrity()), 100),
			"ref" = any2ref(supermatter),
		))
	data["active"] = FALSE
	data["screen"] = SM_MONITOR_SCREEN_MAIN
	data["supermatters"] = per_supermatter_data
	return data

/datum/nano_module/program/supermatter_monitor/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("clear")
			active = null
			screen = SM_MONITOR_SCREEN_MAIN
			return TRUE
		if("refresh")
			refresh()
			return TRUE
		if("set")
			var/obj/machinery/power/supermatter/supermatter = istext(params["ref"]) ? locate(params["ref"]) : null
			if(!istype(supermatter) || !(supermatter in supermatters))
				return FALSE
			active = supermatter
			screen = SM_MONITOR_SCREEN_MAIN
			return TRUE

	if(!istype(active))
		return FALSE

	switch(action)
		if("screen_threshholds")
			screen = SM_MONITOR_SCREEN_THRESHHOLDS
			return TRUE
		if("screen_main")
			screen = SM_MONITOR_SCREEN_MAIN
			return TRUE
		if("set_threshhold")
			var/threshhold_name = params["threshhold"]
			var/category = params["category"]
			if(!(category in list("min_h", "min_l", "max_l", "max_h")))
				return FALSE
			var/list/entry = find_threshhold_entry(threshhold_name)
			if(!islist(entry))
				return FALSE
			var/new_value = isnum(params["value"]) ? params["value"] : text2num(params["value"])
			if(isnull(new_value))
				var/mob/user = ui.user
				new_value = tgui_input_number(user, "Select a new threshold, or set to -1 to disable:", "Threshold", entry[category], 1000000000, -1)
				if(isnull(new_value) || QDELETED(src) || QDELETED(ui) || !istype(active) || tgui_status(user, state) != STATUS_INTERACTIVE)
					return FALSE
			if(new_value < 0)
				new_value = -1
			set_threshhold_value(threshhold_name, category, new_value)
			return TRUE

	return FALSE
