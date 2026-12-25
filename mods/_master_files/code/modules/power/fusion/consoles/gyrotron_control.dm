/obj/machinery/computer/fusion/gyrotron
	tgui_interface = "FusionGyrotronControl"

/obj/machinery/computer/fusion/gyrotron/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	var/datum/local_network/lan = get_local_network()
	var/list/gyrotrons = list()
	if(lan)
		var/list/lan_gyrotrons = lan.get_devices(/obj/machinery/power/emitter/gyrotron)
		for(var/i in 1 to LAZYLEN(lan_gyrotrons))
			var/obj/machinery/power/emitter/gyrotron/G = lan_gyrotrons[i]
			if(!istype(G) || QDELETED(G))
				continue
			gyrotrons += list(list(
				"id" = "#[i]",
				"ref" = "\ref[G]",
				"active" = !!G.active,
				"firedelay" = G.rate,
				"energy" = G.mega_energy,
			))
	.["gyrotrons"] = gyrotrons

/obj/machinery/computer/fusion/gyrotron/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/raw_ref = params["machine"]
	if(!istext(raw_ref) || !length(raw_ref))
		return FALSE
	var/obj/machinery/power/emitter/gyrotron/G = locate(raw_ref)
	var/datum/local_network/lan = get_local_network()
	if(!istype(G) || QDELETED(G) || !lan || !lan.is_connected(G))
		return FALSE
	switch(action)
		if("toggle")
			G.activate(ui.user)
		if("set_power")
			var/raw_val = istext(params["value"]) ? text2num(params["value"]) : params["value"]
			if(!isnum(raw_val))
				return FALSE
			G.mega_energy = clamp(round(raw_val), 1, 50)
			G.change_power_consumption(G.mega_energy * 1500, POWER_USE_ACTIVE)
		if("set_rate")
			var/raw_val = istext(params["value"]) ? text2num(params["value"]) : params["value"]
			if(!isnum(raw_val))
				return FALSE
			G.rate = clamp(round(raw_val), 2, 10)
		else
			return FALSE
	add_fingerprint(ui.user)
	return TRUE
