/obj/machinery/computer/fusion/fuel_control
	tgui_interface = "FusionInjectorControl"

/obj/machinery/computer/fusion/fuel_control/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	var/datum/local_network/lan = get_local_network()
	var/list/injectors = list()
	if(lan)
		var/list/fuel_injectors = lan.get_devices(/obj/machinery/fusion_fuel_injector)
		for(var/i in 1 to LAZYLEN(fuel_injectors))
			var/obj/machinery/fusion_fuel_injector/I = fuel_injectors[i]
			if(!istype(I) || QDELETED(I))
				continue
			injectors += list(list(
				"id" = "#[i]",
				"ref" = "\ref[I]",
				"injecting" = !!I.injecting,
				"has_fuel" = !!I.cur_assembly,
				"fueltype" = I.cur_assembly ? I.cur_assembly.fuel_type : "No Fuel Inserted",
				"depletion" = I.cur_assembly ? clamp(round(I.cur_assembly.percent_depleted * 100), 0, 100) : 100,
				"injection_rate" = clamp(round(I.injection_rate * 100), 1, 100),
			))
	.["injectors"] = injectors

/obj/machinery/computer/fusion/fuel_control/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/datum/local_network/lan = get_local_network()
	if(!lan)
		return FALSE
	var/list/fuel_injectors = lan.get_devices(/obj/machinery/fusion_fuel_injector)
	if(!LAZYLEN(fuel_injectors))
		return FALSE
	switch(action)
		if("global_toggle")
			for(var/obj/machinery/fusion_fuel_injector/F as anything in fuel_injectors)
				if(!istype(F) || QDELETED(F))
					continue
				if(F.injecting)
					F.StopInjecting()
				else
					F.BeginInjecting()
		if("global_rate")
			var/raw_val = istext(params["value"]) ? text2num(params["value"]) : params["value"]
			if(!isnum(raw_val))
				return FALSE
			var/rate = clamp(round(raw_val), 1, 100) / 100
			for(var/obj/machinery/fusion_fuel_injector/F as anything in fuel_injectors)
				if(istype(F) && !QDELETED(F))
					F.injection_rate = rate
		if("toggle_injecting", "injection_rate")
			var/raw_ref = params["machine"]
			if(!istext(raw_ref) || !length(raw_ref))
				return FALSE
			var/obj/machinery/fusion_fuel_injector/I = locate(raw_ref)
			if(!istype(I) || QDELETED(I) || !lan.is_connected(I))
				return FALSE
			if(action == "toggle_injecting")
				if(I.injecting)
					I.StopInjecting()
				else
					I.BeginInjecting()
			else
				var/raw_val = istext(params["value"]) ? text2num(params["value"]) : params["value"]
				if(!isnum(raw_val))
					return FALSE
				I.injection_rate = clamp(round(raw_val), 1, 100) / 100
		else
			return FALSE
	add_fingerprint(ui.user)
	return TRUE
