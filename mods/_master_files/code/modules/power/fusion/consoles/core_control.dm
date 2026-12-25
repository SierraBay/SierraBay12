#define TGUI_MIN_FIELD_STR 1
#define TGUI_MAX_FIELD_STR 10000

/obj/machinery/computer/fusion/core_control
	tgui_interface = "FusionCoreControl"

/obj/machinery/computer/fusion/core_control/proc/tgui_serialize_core(obj/machinery/power/fusion_core/C, index)
	var/list/reactants = list()
	if(C.owned_field && LAZYLEN(C.owned_field.reactants))
		for(var/reactant in C.owned_field.reactants)
			reactants += list(list(
				"name" = reactant,
				"amount" = round(C.owned_field.reactants[reactant], 0.01),
			))
	return list(
		"id" = "#[index]",
		"ref" = "\ref[C]",
		"field" = !!C.owned_field,
		"core_ready" = !!C.check_core_status(),
		"field_strength" = C.field_strength,
		"field_strength_tesla" = round(C.field_strength / 10, 0.1),
		"min_field_str" = TGUI_MIN_FIELD_STR,
		"max_field_str" = TGUI_MAX_FIELD_STR,
		"size" = C.owned_field ? C.owned_field.size : 0,
		"instability" = C.owned_field ? clamp(round(C.owned_field.percent_unstable * 100, 0.1), 0, 100) : 0,
		"temperature" = C.owned_field ? round(C.owned_field.plasma_temperature + 295) : 0,
		"shutdown_safe" = C.owned_field ? !!C.owned_field.is_shutdown_safe() : TRUE,
		"power_avail" = round(C.avail()),
		"power_usage" = round(C.active_power_usage),
		"reactants" = reactants,
	)

/obj/machinery/computer/fusion/core_control/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	var/datum/local_network/lan = get_local_network()
	var/list/cores = list()
	if(lan)
		var/list/fusion_cores = lan.get_devices(/obj/machinery/power/fusion_core)
		for(var/i in 1 to LAZYLEN(fusion_cores))
			var/obj/machinery/power/fusion_core/C = fusion_cores[i]
			if(!istype(C) || QDELETED(C))
				continue
			cores += list(tgui_serialize_core(C, i))
	.["cores"] = cores

/obj/machinery/computer/fusion/core_control/proc/tgui_find_core(raw_ref)
	if(!istext(raw_ref) || !length(raw_ref))
		return null
	var/obj/machinery/power/fusion_core/C = locate(raw_ref)
	var/datum/local_network/lan = get_local_network()
	if(!istype(C) || QDELETED(C) || !lan || !lan.is_connected(C))
		return null
	if(!C.check_core_status())
		return null
	return C

/obj/machinery/computer/fusion/core_control/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/obj/machinery/power/fusion_core/C = tgui_find_core(params["machine"])
	if(!C)
		return FALSE
	switch(action)
		if("toggle_active")
			if(!C.Startup())
				if(!C.owned_field.is_shutdown_safe() && !params["force"])
					return FALSE
				C.Shutdown()
		if("str")
			if(!isnull(params["delta"]))
				var/delta = istext(params["delta"]) ? text2num(params["delta"]) : params["delta"]
				if(!isnum(delta))
					return FALSE
				C.set_strength(clamp(C.field_strength + delta, TGUI_MIN_FIELD_STR, TGUI_MAX_FIELD_STR))
			else if(!isnull(params["value"]))
				var/val = istext(params["value"]) ? text2num(params["value"]) : params["value"]
				if(!isnum(val))
					return FALSE
				C.set_strength(clamp(val, TGUI_MIN_FIELD_STR, TGUI_MAX_FIELD_STR))
			else
				return FALSE
		else
			return FALSE
	add_fingerprint(ui.user)
	return TRUE

#undef TGUI_MIN_FIELD_STR
#undef TGUI_MAX_FIELD_STR
