GLOBAL_LIST_EMPTY(hubs_id)
/obj/machinery/bs_snare_hub
	name = "bluespace snare hub"
	icon = 'mods/machinery/icons/stationobjs.dmi'
	icon_state = "silk_hub"
	density = FALSE

	var/snare_id = ""
	id_tag = ""
	//animations
	var/animation_icon = 'mods/machinery/icons/bs_silk.dmi'
	var/back_animation = "silc_teleport_back"
	var/onhub_animation = "silc_get_hub"

	construct_state = /singleton/machine_construction/default/panel_closed
	uncreated_component_parts = null

/obj/machinery/bs_snare_hub/set_id_tag(nId)
	if(nId in GLOB.hubs_id)
		audible_message(SPAN_WARNING("ERROR, unable to set on this bluespace highway another hub use \"[nId]\" highway."))
		return
	else
		GLOB.hubs_id.Remove(id_tag)
		id_tag = nId
		GLOB.hubs_id.Add(nId)

/obj/machinery/bs_snare_hub/use_tool(obj/item/I, mob/user)
	. = ..()
	if (isMultitool(I))
		set_id_tag(input("Enter HUB id", "HUB ID", id_tag))

/obj/machinery/bs_snare_hub/proc/get_snaring()
	. = list()
	for(var/mob/living/carbon/human/M in SSmobs.mob_list)
		var/obj/item/clothing/U = M?.w_uniform
		if(length(U?.accessories))
			for(var/obj/item/clothing/accessory/bs_silk/snare in U.accessories)
				if(snare?.id_tag == snare_id)
					. += M

/obj/machinery/bs_snare_hub/proc/teleport_mobs()
	if(!(stat & (is_powered())))
		var/list/mobs = get_snaring()
		for(var/mob/living/carbon/human/M in mobs)
			spawn
				animated_teleportation(M, get_turf(src))
		return mobs

/obj/machinery/computer/bs_snare_control
	name = "bluespace snare control"
	icon = 'mods/machinery/icons/computer.dmi'
	icon_state = "computer"

	icon_keyboard = "tech_key"
	icon_screen = "ascent_screen"

	var/list/hubs = list()

/obj/machinery/computer/bs_snare_control/physical_attack_hand(mob/user)
	tgui_interact(user)

/obj/machinery/computer/bs_snare_control/attack_ghost(mob/user)
	tgui_interact(user)

/obj/machinery/computer/bs_snare_control/proc/ui_data4hubs()
	var/list/dot = list()
	for(var/id in hubs)
		var/obj/machinery/bs_snare_hub/h = find_hub_by_ID(id)
		dot += list(list(
			"myId" = id,
			"sId" = istype(h) ? h.snare_id : "",
			"found" = istype(h),
			"powered" = istype(h) ? !!h.is_powered() : FALSE,
		))
	return dot

/obj/machinery/computer/bs_snare_control/proc/find_hub_by_ID(id)
	for(var/obj/machinery/bs_snare_hub/h in SSmachines.machinery) if(id == h.id_tag)
		return h

/obj/machinery/computer/bs_snare_control/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "BsSnareControl", "BS Snare Control")
		ui.open()

/obj/machinery/computer/bs_snare_control/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	data["hubs"] = ui_data4hubs()
	return data

/*
/obj/machinery/computer/bs_snare_control/proc/find_hubs_ID()
	. = list()
	for(var/obj/machinery/bs_snare_hub/HUB in SSmachines.machinery) if(HUB.id_tag in hubs)
		. += HUB.id_tag
*/
/obj/machinery/computer/bs_snare_control/proc/find_hubs()
	. = list()
	for(var/id in hubs)
		. += find_hub_by_ID(id)

/obj/machinery/computer/bs_snare_control/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return TRUE

	var/mob/user = ui.user

	switch(action)
		if("catch_snaring")
			var/hub_id = params["hub_id"]
			if(!istext(hub_id))
				return FALSE
			var/obj/machinery/bs_snare_hub/hub = find_hub_by_ID(hub_id)
			if(!hub || !length(hub.teleport_mobs()))
				playsound(loc, 'sound/machines/buzz-sigh.ogg', 50, 1, -1)
				audible_message(SPAN_WARNING("The [src.name] buzzes and state \"SNARE EITHER DISABLED OR NOT AVAILABLE, TRY TO PROBE IT AGAIN, IF YOU ARE SURE THAT THE SNARE IN A GOOD CONDITION OR CONNECTED TO USER.\""),
								SPAN_WARNING("The [src.name] buzzes and state something."),
								hearing_distance = 5
							)
			return TRUE

		if("add_id")
			var/new_id = params["hub_id"]
			if(isnull(new_id) || !istext(new_id) || !length(trimtext(new_id)))
				new_id = tgui_input_text(user, "Enter HUB id.", "HUB ID", max_length = MAX_NAME_LEN, encode = FALSE)
			else
				new_id = sanitize(new_id, MAX_NAME_LEN, encode = 0)
			if(QDELETED(src) || !istext(new_id) || !length(new_id))
				return TRUE
			if(!Adjacent(user))
				to_chat(user, SPAN_WARNING("You are too far from [src]."))
				return TRUE
			if(!(new_id in hubs))
				hubs += new_id
			return TRUE

		if("remove_id")
			var/hub_id = params["hub_id"]
			if(!istext(hub_id))
				return FALSE
			hubs.Remove(hub_id)
			return TRUE

		if("set_id")
			var/hub_id = params["hub_id"]
			if(!istext(hub_id))
				return FALSE
			var/obj/machinery/bs_snare_hub/h = find_hub_by_ID(hub_id)
			if(!h)
				return TRUE
			var/new_snare = tgui_input_text(user, "Enter new BS Snare ID", "Snare ID", h.snare_id, max_length = MAX_NAME_LEN, encode = FALSE)
			if(QDELETED(src) || QDELETED(h) || isnull(new_snare))
				return TRUE
			if(!Adjacent(user))
				to_chat(user, SPAN_WARNING("You are too far from [src]."))
				return TRUE
			h.snare_id = new_snare
			return TRUE

	return FALSE
