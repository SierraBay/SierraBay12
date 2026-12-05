#define SHIELDGEN_OFF 0
#define SHIELDGEN_DISCHARGING 1
#define SHIELDGEN_RUNNING 2
#define SHIELDGEN_IDLE 3
#define SHIELDGEN_SPINNING_UP 4

#define SHIELDGEN_MODEFLAG_PHOTONIC 2
#define SHIELDGEN_MODEFLAG_HULL 64
#define SHIELDGEN_MODEFLAG_BYPASS 128
#define SHIELDGEN_MODEFLAG_OVERCHARGE 256

#define SHIELDGEN_DISPERSION_RATE (10000 KILOWATTS)

/obj/machinery/power/shield_generator/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/power/shield_generator/tgui_status(mob/user, datum/tgui_state/state)
	if(panel_open)
		return STATUS_CLOSE
	if(issilicon(user) && !Adjacent(user) && ai_control_disabled)
		return min(..(), STATUS_UPDATE)
	return ..()

/obj/machinery/power/shield_generator/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "ShieldGenerator", name)
		ui.open()

/obj/machinery/power/shield_generator/tgui_static_data(mob/user)
	var/static/list/holomap_cache = list()
	var/list/data = list()
	var/cache_key = "[z]"
	if(!islist(holomap_cache[cache_key]))
		var/datum/holomapdata/HD = SSminimap?.holomaps?[z]
		var/min_x = world.maxx
		var/min_y = world.maxy
		var/max_x = 1
		var/max_y = 1
		for(var/tx in 1 to world.maxx)
			for(var/ty in 1 to world.maxy)
				var/turf/T = locate(tx, ty, z)
				if(T && !istype(T, /turf/space))
					var/area/A = T.loc
					if(!(A.area_flags & AREA_FLAG_HIDE_FROM_HOLOMAP))
						min_x = min(min_x, tx)
						min_y = min(min_y, ty)
						max_x = max(max_x, tx)
						max_y = max(max_y, ty)
		if(min_x > max_x)
			min_x = 1
			min_y = 1
			max_x = world.maxx
			max_y = world.maxy
		else
			min_x = max(1, min_x - 10)
			min_y = max(1, min_y - 10)
			max_x = min(world.maxx, max_x + 10)
			max_y = min(world.maxy, max_y + 10)

		var/img_b64 = null
		if(HD?.holomap_base)
			var/icon/I = icon(HD.holomap_base)
			I.Crop(min_x, min_y, max_x, max_y)
			I.Blend(HOLOMAP_HOLOFIER, ICON_MULTIPLY)
			img_b64 = icon2base64(I, "shieldgen_holomap_[z]")

		holomap_cache[cache_key] = list(
			"holomap" = img_b64,
			"crop_x" = min_x,
			"crop_y" = min_y,
			"map_width" = max_x - min_x + 1,
			"map_height" = max_y - min_y + 1,
		)

	var/list/cached = holomap_cache[cache_key]
	data["holomap"] = cached["holomap"]
	data["crop_x"] = cached["crop_x"]
	data["crop_y"] = cached["crop_y"]
	data["map_width"] = cached["map_width"]
	data["map_height"] = cached["map_height"]
	data["world_maxx"] = world.maxx
	data["gen_x"] = x
	data["gen_y"] = y
	data["gen_z"] = z
	data["idle_valid_values"] = idle_valid_values
	return data

/obj/machinery/power/shield_generator/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	var/max_mj = round(max_energy / 1000000, 0.1)
	var/cur_mj = round(current_energy / 1000000, 0.1)

	data["running"] = running
	data["modes"] = get_flag_descriptions()
	data["overloaded"] = !!overloaded
	data["mitigation_max"] = mitigation_max
	data["mitigation_physical"] = round(mitigation_physical, 0.1)
	data["mitigation_em"] = round(mitigation_em, 0.1)
	data["mitigation_heat"] = round(mitigation_heat, 0.1)
	data["field_integrity"] = field_integrity()
	data["max_energy"] = max_mj
	data["current_energy"] = cur_mj
	data["percentage_energy"] = max_mj ? round(cur_mj / max_mj * 100) : 0
	data["total_segments"] = field_segments ? length(field_segments) : 0
	data["functional_segments"] = damaged_segments ? data["total_segments"] - length(damaged_segments) : data["total_segments"]
	data["field_radius"] = field_radius
	data["target_radius"] = target_radius
	data["input_cap_kw"] = round(input_cap / 1000)
	data["upkeep_power_usage"] = round(upkeep_power_usage / 1000, 0.1)
	data["power_usage"] = round(power_usage / 1000)
	data["hacked"] = !!hacked
	data["offline_for"] = offline_for * 2
	data["idle_multiplier"] = idle_multiplier
	data["spinup_counter"] = spinup_counter
	data["mode_changes_locked"] = !!mode_changes_locked
	data["input_cut"] = !!input_cut
	data["hull_mode"] = !!check_flag(SHIELDGEN_MODEFLAG_HULL)
	data["overcharged"] = !!check_flag(SHIELDGEN_MODEFLAG_OVERCHARGE)
	data["photonic"] = !!check_flag(SHIELDGEN_MODEFLAG_PHOTONIC)

	var/list/shield_pts = list()
	var/list/damaged_pts = list()
	if(running == SHIELDGEN_RUNNING)
		if(check_flag(SHIELDGEN_MODEFLAG_HULL))
			for(var/obj/shield/S as anything in field_segments)
				if(S.z != z)
					continue
				if(S.disabled_for || S.diffused_for)
					damaged_pts += S.x
					damaged_pts += S.y
				else
					shield_pts += S.x
					shield_pts += S.y
		else
			for(var/obj/shield/S as anything in damaged_segments)
				if(S.z == z)
					damaged_pts += S.x
					damaged_pts += S.y
	data["shield_pts"] = shield_pts
	data["damaged_pts"] = damaged_pts
	return data

/obj/machinery/power/shield_generator/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("begin_shutdown")
			if(running < SHIELDGEN_RUNNING)
				return FALSE
			set_idle(TRUE)
			running = SHIELDGEN_DISCHARGING
			return TRUE

		if("start_generator")
			if(offline_for)
				return FALSE
			set_idle(TRUE)
			return TRUE

		if("toggle_idle")
			if(running < SHIELDGEN_RUNNING)
				return FALSE
			set_idle(text2num(params["idle"]))
			return TRUE

		if("emergency_shutdown")
			if(!running || !hacked)
				return FALSE
			offline_for = round(current_energy / (SHIELDGEN_DISPERSION_RATE / 1.5))
			var/old_energy = current_energy
			shutdown_field()
			log_and_message_admins("has triggered \the [src]'s emergency shutdown!", usr)
			empulse(src, old_energy / 60000000, old_energy / 32000000, 1)
			return TRUE

	if(mode_changes_locked)
		return FALSE

	switch(action)
		if("set_range")
			var/new_range = text2num(params["range"])
			if(isnull(new_range))
				return FALSE
			target_radius = clamp(round(new_range), 1, world.maxx)
			return TRUE

		if("set_input_cap")
			var/new_cap = text2num(params["cap"])
			if(isnull(new_cap))
				return FALSE
			input_cap = max(0, round(new_cap)) * 1000
			return TRUE

		if("toggle_mode")
			var/flag = text2num(params["flag"])
			if(isnull(flag))
				return FALSE
			if((flag & (SHIELDGEN_MODEFLAG_BYPASS | SHIELDGEN_MODEFLAG_OVERCHARGE)) && !hacked)
				return FALSE
			toggle_flag(flag)
			return TRUE

		if("switch_idle")
			if(running == SHIELDGEN_SPINNING_UP)
				return FALSE
			var/new_idle = text2num(params["idle"])
			if(new_idle in idle_valid_values)
				idle_multiplier = new_idle
				return TRUE
			return FALSE

#undef SHIELDGEN_OFF
#undef SHIELDGEN_DISCHARGING
#undef SHIELDGEN_RUNNING
#undef SHIELDGEN_IDLE
#undef SHIELDGEN_SPINNING_UP
#undef SHIELDGEN_MODEFLAG_PHOTONIC
#undef SHIELDGEN_MODEFLAG_HULL
#undef SHIELDGEN_MODEFLAG_BYPASS
#undef SHIELDGEN_MODEFLAG_OVERCHARGE
#undef SHIELDGEN_DISPERSION_RATE