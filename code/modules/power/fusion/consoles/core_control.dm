/obj/machinery/computer/fusion/core_control
	name = "\improper R-UST Mk. 8 core control"
	ui_template = "fusion_core_control.tmpl"

/obj/machinery/computer/fusion/core_control/OnTopic(mob/user, href_list, datum/topic_state/state)

	if(href_list["toggle_active"] || href_list["str"])
		var/obj/machinery/power/fusion_core/C = locate(href_list["machine"])
		if(!istype(C))
			return TOPIC_NOACTION

		var/datum/local_network/lan = get_local_network()
		if(!lan || !lan.is_connected(C))
			return TOPIC_NOACTION

		if(!C.check_core_status())
			return TOPIC_NOACTION

		if(href_list["toggle_active"])
			if(!C.Startup()) //Startup() whilst the device is active will return null.
				if(!C.owned_field.is_shutdown_safe())
					if(alert(user, "Shutting down this fusion core without proper safety procedures will cause serious damage, do you wish to continue?", "Shut Down?", "Yes", "No") == "No")
						return TOPIC_NOACTION
				C.Shutdown()
			return TOPIC_REFRESH

		if(href_list["str"] && C)
			var/val = text2num(href_list["str"])
			if(!val) //Value is 0, which is manual entering.
				C.set_strength(input("Enter the new field power density (W.m^-3)", "Fusion Control", C.field_strength) as num)
			else
				C.set_strength(C.field_strength + val)
			return TOPIC_REFRESH

/obj/machinery/computer/fusion/core_control/build_ui_data()
	. = ..()
	var/datum/extension/local_network_member/fusion = get_extension(src, /datum/extension/local_network_member)
	var/datum/local_network/lan = fusion.get_local_network()
	var/list/cores = list()
	if(lan)
		var/list/fusion_cores = lan.get_devices(/obj/machinery/power/fusion_core)
		for(var/i = 1 to LAZYLEN(fusion_cores))
			var/list/core = list()
			var/obj/machinery/power/fusion_core/C = fusion_cores[i]
			core["id"] =          "#[i]"
			core["ref"] =         "\ref[C]"
			core["field"] =       !isnull(C.owned_field)
			core["power"] =       "[C.field_strength/10.0] tesla"
			core["size"] =        C.owned_field ? "[C.owned_field.size] meter\s" : "Field offline."
			core["instability"] = C.owned_field ? "[C.owned_field.percent_unstable * 100]%" : "Field offline."
			core["temperature"] = C.owned_field ? "[C.owned_field.plasma_temperature + 295]K" : "Field offline."
			core["powerstatus"] = "[C.avail()]/[C.active_power_usage] W"
			var/fuel_string = "<table width = '100%'>"
			if(C.owned_field && LAZYLEN(C.owned_field.reactants))
				for(var/reactant in C.owned_field.reactants)
					fuel_string += "<tr><td>[reactant]</td><td>[C.owned_field.reactants[reactant]]</td></tr>"
			else
				fuel_string += "<tr><td colspan = 2>Nothing.</td></tr>"
			fuel_string += "</table>"
			core["fuel"] = fuel_string

			cores += list(core)
	.["cores"] = cores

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
