/obj/machinery/power/supermatter/explode()
	if(exploded)
		return ..()

	var/turf/pull_start_turf = get_turf(src)
	if(istype(pull_start_turf))
		for(var/mob/M in GLOB.player_list)
			if(!M || !M.client)
				continue
			var/turf/T = get_turf(M)
			if(T && (T.z == pull_start_turf.z) && (get_dist(T, pull_start_turf) <= 14) && !isdeaf(M))
				sound_to(M, 'mods/utility_items/sounds/sm_pnr_mixed.ogg')

	return ..()

/obj/machinery/power/supermatter/Destroy()
	if(exploded)
		var/turf/detonation_turf = get_turf(src)
		if(istype(detonation_turf))
			for(var/mob/M in GLOB.player_list)
				if(!M || !M.client)
					continue
				var/turf/T = get_turf(M)
				if(T && (T.z == detonation_turf.z) && (get_dist(T, detonation_turf) <= 14) && !isdeaf(M))
					sound_to(M, 'mods/utility_items/sounds/smcombined.ogg')

			var/list/affected_z = GetConnectedZlevels(detonation_turf.z)
			for(var/mob/M in GLOB.player_list)
				if(!M || !M.client)
					continue
				var/turf/T = get_turf(M)
				if(T && (T.z in affected_z) && !istype(M, /mob/new_player) && !isdeaf(M))
					sound_to(M, 'mods/utility_items/sounds/sm_delam_echo.ogg')

	return ..()

/obj/machinery/power/supermatter/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/power/supermatter/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/power/supermatter/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "SupermatterCrystal", capitalize(name))
		ui.open()

/obj/machinery/power/supermatter/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/gas_mixture/env = null
	var/turf/T = get_turf(src)
	if(istype(T))
		env = T.return_air()
	return list(
		"integrity_percentage" = clamp(round(get_integrity()), 0, 100),
		"ambient_temp" = env ? round(env.temperature) : 0,
		"ambient_pressure" = env ? round(env.return_pressure()) : 0,
		"critical_temperature" = critical_temperature,
		"detonating" = !!grav_pulling,
		"energy" = round(power, 0.01),
		"shutdown_phase" = shutdown_phase,
		"status_code" = get_status(),
	)
