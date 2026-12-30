#define MODE_AREA "AREA"
#define MODE_SINGLE "SINGLE"

/datum/build_mode/atmosphere
	name = "Atmosphere Editor"
	icon_state = "buildmode13"
	var/area/env_area
	var/datum/gas_mixture/enviroment
	var/atom/selected_object
	var/list/valid_gases = list()
	var/mode = MODE_AREA
	var/simmed = TRUE
	var/help_text = {"\
	***** Build Mode: Atmosphere ******
	Left Click         - Open atmosphere editor

	Modes:
	AREA - Edits the atmosphere of all turfs in a selected a area.
	SINGLE - Edits the atmosphere of a single object or turf. Works with containers (tanks, canisters, etc...)

	************************************\
	"}

/datum/build_mode/atmosphere/New()
	. = ..()
	valid_gases = gas_data.gases.Copy()

/datum/build_mode/atmosphere/Help()
	to_chat(user, SPAN_NOTICE(help_text))

/datum/build_mode/atmosphere/ui_interact(mob/user, ui_key = "atmosphere_editor", datum/nanoui/ui = null, force_open = 1, master_ui = null, datum/topic_state/state = GLOB.default_state)
// [SIERRA-EDIT] - Forward NanoUI entrypoint to TGUI
	tgui_interact(user)
// [/SIERRA-EDIT]

// [SIERRA-ADD] - TGUI backend for Buildmode Atmosphere Editor
/datum/build_mode/atmosphere/tgui_state(mob/user)
	return GLOB.tgui_admin_state

/datum/build_mode/atmosphere/tgui_status(mob/user, datum/tgui_state/state)
	if(!user?.client || !isadmin(user) || !check_rights(R_BUILDMODE, FALSE, user))
		return STATUS_CLOSE
	return ..()

/datum/build_mode/atmosphere/tgui_interact(mob/user, datum/tgui/ui)
	if(!enviroment)
		to_chat(user, SPAN_WARNING("Could not retrieve atmosphere data for the selected target!"))
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "AtmosphereEditor", name)
		ui.open()

/datum/build_mode/atmosphere/tgui_static_data(mob/user)
	var/list/gas_catalog = list()
	for(var/gas_id in valid_gases)
		gas_catalog += list(list(
			"id" = gas_id,
			"name" = gas_data.name[gas_id] || gas_id,
			"symbol" = gas_data.symbol[gas_id] || gas_id,
		))
	return list(
		"valid_gases" = gas_catalog,
	)

/datum/build_mode/atmosphere/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	refresh_environment()
	var/list/target_info = get_target_atmospheres()
	var/list/gases_list = list()
	var/total_moles = 0
	var/temperature = 0
	var/volume = 0
	var/pressure = 0

	if(enviroment)
		total_moles = enviroment.total_moles
		temperature = enviroment.temperature
		volume = enviroment.volume
		pressure = enviroment.return_pressure()
		for(var/gas_id in enviroment.gas)
			gases_list += list(list(
				"id" = gas_id,
				"name" = gas_data.name[gas_id] || gas_id,
				"symbol" = gas_data.symbol[gas_id] || gas_id,
				"moles" = enviroment.gas[gas_id],
			))

	var/target_title = "No target"
	var/is_container = FALSE
	switch(mode)
		if(MODE_AREA)
			target_title = env_area ? "[env_area]" : "No area"
		if(MODE_SINGLE)
			if(selected_object)
				is_container = is_atmos_container(selected_object)
				target_title = is_container ? "[selected_object] (CONTAINER)" : "[selected_object]"

	return list(
		"title" = target_title,
		"mode" = mode,
		"simulated" = !!target_info["simulated"],
		"is_container" = !!is_container,
		"total_moles" = total_moles,
		"temperature" = temperature,
		"pressure" = pressure,
		"volume_total" = volume,
		"gases" = gases_list,
		"is_exoplanet" = !!(mode == MODE_AREA && env_area?.planetary_surface),
	)

/datum/build_mode/atmosphere/proc/refresh_environment()
	switch(mode)
		if(MODE_AREA)
			var/turf/T = get_turf(selected_object)
			if(T)
				enviroment = T.return_air()
		if(MODE_SINGLE)
			if(selected_object)
				enviroment = selected_object.return_air()

/datum/build_mode/atmosphere/proc/get_target_atmospheres()
	var/list/atmospheres = list()
	var/is_simmed = TRUE
	switch(mode)
		if(MODE_AREA)
			if(env_area)
				if(ispath(env_area.base_turf, /turf/unsimulated))
					is_simmed = FALSE
				atmospheres = get_area_turfs(env_area)
		if(MODE_SINGLE)
			if(selected_object)
				if(istype(selected_object, /turf/unsimulated) || istype(selected_object.loc, /turf/unsimulated))
					is_simmed = FALSE
				atmospheres += selected_object
	return list("simulated" = is_simmed, "targets" = atmospheres)

/datum/build_mode/atmosphere/proc/parse_finite_num(raw_value)
	var/num_val = isnum(raw_value) ? raw_value : (istext(raw_value) ? text2num(raw_value) : null)
	if(!isnum(num_val) || isnan(num_val) || isinf(num_val))
		return null
	return num_val

/datum/build_mode/atmosphere/proc/sync_exoplanet_atmosphere()
	if(mode != MODE_AREA || !env_area?.planetary_surface || !enviroment)
		return
	var/obj/overmap/visitable/sector/exoplanet/E = map_sectors["[env_area.z]"]
	if(istype(E))
		E.exterior_atmosphere.gas = enviroment.gas.Copy()
		E.exterior_atmosphere.temperature = enviroment.temperature
		E.exterior_atmosphere.update_values()
		E.exterior_atmosphere.check_tile_graphic()

/datum/build_mode/atmosphere/proc/apply_temperature(list/targets, is_simmed, temp)
	if(!is_simmed)
		for(var/turf/unsimulated/T in targets)
			T.temperature = temp
			update_unsimmed_connections(T)
		return
	for(var/atom/A in targets)
		var/datum/gas_mixture/G = A.return_air()
		if(G)
			G.temperature = temp
			G.update_values()

/datum/build_mode/atmosphere/proc/apply_moles_delta(list/targets, is_simmed, moles)
	if(!is_simmed)
		for(var/turf/unsimulated/T in targets)
			if(!islist(T.initial_gas) || !length(T.initial_gas))
				continue
			var/per_gas = moles / length(T.initial_gas)
			for(var/gas_id in T.initial_gas)
				T.initial_gas[gas_id] = max(0, T.initial_gas[gas_id] + per_gas)
			update_unsimmed_connections(T)
		return
	for(var/atom/A in targets)
		var/datum/gas_mixture/G = A.return_air()
		if(!G)
			continue
		for(var/g in G.gas)
			G.adjust_gas(g, moles)

/datum/build_mode/atmosphere/proc/apply_target_pressure(list/targets, is_simmed, target_pressure)
	if(!is_simmed)
		for(var/turf/unsimulated/T in targets)
			if(!islist(T.initial_gas) || !length(T.initial_gas) || T.temperature <= 0)
				continue
			var/current_total = 0
			for(var/gas_id in T.initial_gas)
				current_total += max(0, T.initial_gas[gas_id])
			if(current_total <= 0)
				continue
			var/desired_total = target_pressure * CELL_VOLUME / (R_IDEAL_GAS_EQUATION * T.temperature)
			var/ratio = max(0, desired_total / current_total)
			for(var/gas_id in T.initial_gas)
				T.initial_gas[gas_id] = max(0, T.initial_gas[gas_id] * ratio)
			update_unsimmed_connections(T)
		return
	for(var/atom/A in targets)
		var/datum/gas_mixture/G = A.return_air()
		if(!G || G.total_moles <= 0 || G.temperature <= 0 || G.volume <= 0)
			continue
		var/desired_total = target_pressure * G.volume / (R_IDEAL_GAS_EQUATION * G.temperature)
		var/ratio = max(0, desired_total / G.total_moles)
		for(var/gas_id in G.gas)
			G.gas[gas_id] = max(0, G.gas[gas_id] * ratio)
		G.update_values()

/datum/build_mode/atmosphere/proc/apply_gas_amount(list/targets, is_simmed, gas_id, moles)
	if(!is_simmed)
		for(var/turf/unsimulated/T in targets)
			if(!islist(T.initial_gas))
				T.initial_gas = list()
			T.initial_gas[gas_id] = moles
			if(moles <= 0)
				T.initial_gas -= gas_id
			update_unsimmed_connections(T)
		return
	for(var/atom/A in targets)
		var/datum/gas_mixture/G = A.return_air()
		if(!G)
			continue
		G.gas[gas_id] = moles
		G.update_values()

/datum/build_mode/atmosphere/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/list/target_info = get_target_atmospheres()
	var/is_simmed = target_info["simulated"]
	var/list/atmospheres = target_info["targets"]
	simmed = is_simmed

	switch(action)
		if("change_mode")
			var/new_mode = params["mode"]
			if(istext(new_mode) && (new_mode in list(MODE_AREA, MODE_SINGLE)))
				mode = new_mode
				refresh_environment()
				return TRUE
			return FALSE

		if("temperature")
			var/temp = parse_finite_num(params["temperature"])
			if(isnull(temp))
				return FALSE
			temp = clamp(temp, 0, 1000000)
			apply_temperature(atmospheres, is_simmed, temp)
			refresh_environment()
			sync_exoplanet_atmosphere()
			return TRUE

		if("moles_total")
			var/moles = parse_finite_num(params["moles"])
			if(isnull(moles) || moles == 0)
				return FALSE
			moles = clamp(moles, -1000000, 1000000)
			apply_moles_delta(atmospheres, is_simmed, moles)
			refresh_environment()
			sync_exoplanet_atmosphere()
			return TRUE

		if("set_pressure")
			var/pressure = parse_finite_num(params["pressure"])
			if(isnull(pressure))
				return FALSE
			pressure = clamp(pressure, 0, 1000000)
			apply_target_pressure(atmospheres, is_simmed, pressure)
			refresh_environment()
			sync_exoplanet_atmosphere()
			return TRUE

		if("modify_gas", "add_gas")
			var/gas_id = params["gas"]
			if(!istext(gas_id) || !(gas_id in valid_gases))
				return FALSE
			var/moles = parse_finite_num(params["moles"])
			if(isnull(moles))
				return FALSE
			moles = clamp(moles, 0, 1000000)
			apply_gas_amount(atmospheres, is_simmed, gas_id, moles)
			refresh_environment()
			sync_exoplanet_atmosphere()
			return TRUE

		if("remove_gas")
			var/gas_id = params["gas"]
			if(!istext(gas_id) || !(gas_id in valid_gases))
				return FALSE
			apply_gas_amount(atmospheres, is_simmed, gas_id, 0)
			refresh_environment()
			sync_exoplanet_atmosphere()
			return TRUE

		if("set_predefined_atmos")
			var/option = params["preset"]
			if(!istext(option))
				return FALSE
			var/list/gasses = list()
			var/temperature = 0
			switch(option)
				if("o2n2_standard")
					gasses = list(GAS_OXYGEN = MOLES_O2STANDARD, GAS_NITROGEN = MOLES_N2STANDARD)
					temperature = 294
				else
					return FALSE

			if(!is_simmed)
				for(var/turf/unsimulated/T in atmospheres)
					T.initial_gas = gasses.Copy()
					T.temperature = temperature
					update_unsimmed_connections(T)
			else
				for(var/atom/A in atmospheres)
					var/datum/gas_mixture/G = A.return_air()
					if(!G)
						continue
					G.gas = gasses.Copy()
					G.temperature = temperature
					G.update_values()
			refresh_environment()
			sync_exoplanet_atmosphere()
			return TRUE

	return FALSE
// [/SIERRA-ADD]

// [SIERRA-REMOVE] - Replaced NanoUI CanUseTopic and Topic with TGUI state/status/act
/*
/datum/build_mode/atmosphere/CanUseTopic(mob/user)
	if (!isadmin(user))
		return STATUS_CLOSE
	return ..()

/datum/build_mode/atmosphere/Topic(user, href_list)
	var/list/atmospheres = list()

	switch (mode)
		if (MODE_AREA)
			if (ispath(env_area.base_turf, /turf/unsimulated))
				simmed = FALSE
			atmospheres = get_area_turfs(env_area)
		if (MODE_SINGLE)
			if (istype(selected_object.loc, /turf/unsimulated))
				simmed = FALSE
			atmospheres += selected_object

	if (href_list["change_mode"])
		var/new_mode = input("Change editor mode", "Change Mode") as null | anything in list(MODE_AREA, MODE_SINGLE)

		if (new_mode)
			mode = new_mode

		return TOPIC_HANDLED

	if (href_list["temperature"])
		var/temp = input("Set Temperature (Kelvin)", "Temperature") as num | null

		if (!simmed)
			for (var/turf/unsimulated/T in atmospheres)
				T.temperature = temp
				update_unsimmed_connections(T)
			return

		if (!isnull(temp))
			for (var/turf/T in atmospheres)
				var/datum/gas_mixture/G = T.return_air()
				G.temperature = temp
				G.update_values()


		. = TOPIC_HANDLED

	if (href_list["moles_total"])
		var/moles = input("Add/Subtract Moles", "Moles") as num | null

		if (!simmed)
			for (var/turf/unsimulated/T in atmospheres)
				var/new_moles = length(T.initial_gas) / moles

				for (var/gas in T.initial_gas)
					T.initial_gas[gas] = new_moles

				update_unsimmed_connections(T)
			return

		if (!isnull(moles))
			for (var/turf/T in atmospheres)
				var/datum/gas_mixture/G = T.return_air()
				for (var/g in G.gas)
					G.adjust_gas(g, moles)

		. = TOPIC_HANDLED

	if (href_list["modify_gas"])
		var/gas_id = href_list["modify_gas"]
		var/moles = input("Set [gas_id]'s Mole Count]", "Moles") as num | null

		if (!simmed)
			for (var/turf/unsimulated/T in atmospheres)
				T.initial_gas[gas_id] = moles
				update_unsimmed_connections(T)
			return

		if (!isnull(moles))
			for (var/turf/T in atmospheres)
				var/datum/gas_mixture/G = T.return_air()
				var/list/gases = G.gas

				gases[gas_id] = moles
				G.update_values()

		. = TOPIC_HANDLED

	if (href_list["add_gas"])
		var/gas = input("Add a gas", "Gas") as null | anything in valid_gases

		if (gas)
			var/moles = input("How many moles?", "Moles") as num | null

			if (!simmed)
				for (var/turf/unsimulated/T in atmospheres)
					T.initial_gas[gas] = moles
					update_unsimmed_connections(T)
				return

			if (moles)
				for (var/turf/T in atmospheres)
					var/datum/gas_mixture/G = T.return_air()
					G.gas[gas] = moles
					G.update_values()

		. = TOPIC_HANDLED

	if (href_list["remove_gas"])
		var/gas = input("Remove a gas from the mix", "Remove Gas") as null | anything in enviroment.gas

		if (gas)
			if (!simmed)
				for (var/turf/unsimulated/T in atmospheres)
					T.initial_gas[gas] = 0
					update_unsimmed_connections(T)
				return

			for (var/turf/T in atmospheres)
				var/datum/gas_mixture/G = T.return_air()
				G.gas[gas] = 0
				G.update_values()

		. = TOPIC_HANDLED

	if (href_list["set_predefined_atmos"])
		var/option = href_list["set_predefined_atmos"]
		var/list/gasses = list()
		var/temperature

		if (option == "o2n2_standard")
			gasses = list(GAS_OXYGEN = MOLES_O2STANDARD, GAS_NITROGEN = MOLES_N2STANDARD)
			temperature = 294

		if (!simmed)
			for (var/turf/unsimulated/T in atmospheres)
				T.initial_gas = gasses
				T.temperature = temperature
				update_unsimmed_connections(T)
			return

		if (length(gasses))
			for (var/turf/T in atmospheres)
				var/datum/gas_mixture/G = T.return_air()
				for (var/gas in G.gas)
					G.gas[gas] = 0

			for (var/turf/T in atmospheres)
				var/datum/gas_mixture/G = T.return_air()
				for (var/new_gas in gasses)
					G.gas = gasses.Copy()
					G.adjust_gas_temp(new_gas, gasses[new_gas], temperature)

		. = TOPIC_HANDLED

	if (mode == MODE_AREA && env_area.planetary_surface)
		//Set exoplanet atmosphere else this won't work
		var/obj/overmap/visitable/sector/exoplanet/E = map_sectors["[env_area.z]"]
		if (istype(E))
			E.exterior_atmosphere.gas = enviroment.gas.Copy()
			E.exterior_atmosphere.temperature = enviroment.temperature
			E.exterior_atmosphere.update_values()
			E.exterior_atmosphere.check_tile_graphic()
*/
// [/SIERRA-REMOVE]

/datum/build_mode/atmosphere/OnClick(atom/object, list/pa)
	selected_object = object
	env_area = get_area(object)

	switch (mode)
		if (MODE_AREA)
			var/turf/T = get_turf(object)
			enviroment = T.return_air()
		if (MODE_SINGLE)
			enviroment = object.return_air()

// [SIERRA-EDIT] - Open TGUI AtmosphereEditor instead of NanoUI
	tgui_interact(user)
// [/SIERRA-EDIT]

/datum/build_mode/atmosphere/proc/is_atmos_container(atom/object)
	var/list/container_types = list(
		/obj/item/tank,
		/obj/item/latexballon,
		/obj/machinery/portable_atmospherics,
		/obj/machinery/atmospherics/unary
	)

	for (var/type in container_types)
		if (istype(object, type))
			return TRUE

	return FALSE

/datum/build_mode/atmosphere/proc/update_unsimmed_connections(turf/unsimulated/T)
	if (T.connections)
		var/connection_manager/manager = T.connections

		if (manager.N)
			set_zone_update(manager.N)

		if (manager.S)
			set_zone_update(manager.S)

		if (manager.E)
			set_zone_update(manager.E)

		if (manager.W)
			set_zone_update(manager.W)

		if (manager.U)
			set_zone_update(manager.U)

		if (manager.D)
			set_zone_update(manager.D)

		manager.update_all()


/datum/build_mode/atmosphere/proc/set_zone_update(connection/C)
	C.zoneA = null
	C.zoneB = null
