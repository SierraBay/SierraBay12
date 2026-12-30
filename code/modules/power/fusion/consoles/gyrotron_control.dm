/obj/machinery/computer/fusion/gyrotron
	name = "gyrotron control console"
	icon_keyboard = "med_key"
	icon_screen = "gyrotron_screen"
	light_color = COLOR_BLUE
	ui_template = "fusion_gyrotron_control.tmpl"

/obj/machinery/computer/fusion/gyrotron/OnTopic(mob/user, href_list, datum/topic_state/state)

	if(href_list["modifypower"] || href_list["modifyrate"] || href_list["toggle"])

		var/obj/machinery/power/emitter/gyrotron/G = locate(href_list["machine"])
		if(!istype(G))
			return TOPIC_NOACTION

		var/datum/local_network/lan = get_local_network()
		var/list/gyrotrons = lan.get_devices(/obj/machinery/power/emitter/gyrotron)
		if(!lan || !gyrotrons || !gyrotrons[G])
			return TOPIC_NOACTION

		if(href_list["modifypower"])
			var/new_val = input("Enter new emission power level (1 - 50)", "Modifying power level", G.mega_energy) as num
			if(!istype(G))
				return TOPIC_NOACTION
			if(!new_val)
				to_chat(user, SPAN_WARNING("That's not a valid number."))
				return TOPIC_NOACTION
			G.mega_energy = clamp(new_val, 1, 50)
			G.change_power_consumption(G.mega_energy * 1500, POWER_USE_ACTIVE)
			return TOPIC_REFRESH

		if(href_list["modifyrate"])
			var/new_val = input("Enter new emission delay between 2 and 10 seconds.", "Modifying emission rate", G.rate) as num
			if(!istype(G))
				return TOPIC_NOACTION
			if(!new_val)
				to_chat(user, SPAN_WARNING("That's not a valid number."))
				return TOPIC_NOACTION
			G.rate = clamp(new_val, 2, 10)
			return TOPIC_REFRESH

		if(href_list["toggle"])
			G.activate(user)
			return TOPIC_REFRESH

/obj/machinery/computer/fusion/gyrotron/build_ui_data()
	. = ..()
	var/datum/extension/local_network_member/fusion = get_extension(src, /datum/extension/local_network_member)
	var/datum/local_network/lan = fusion.get_local_network()
	var/list/gyrotrons = list()
	if(lan && gyrotrons)
		var/list/lan_gyrotrons = lan.get_devices(/obj/machinery/power/emitter/gyrotron)
		for(var/i = 1 to LAZYLEN(lan_gyrotrons))
			var/list/gyrotron = list()
			var/obj/machinery/power/emitter/gyrotron/G = lan_gyrotrons[i]
			gyrotron["id"] =        "#[i]"
			gyrotron["ref"] =       "\ref[G]"
			gyrotron["active"] =    G.active
			gyrotron["firedelay"] = G.rate
			gyrotron["energy"] = G.mega_energy
			gyrotrons += list(gyrotron)
	.["gyrotrons"] = gyrotrons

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
