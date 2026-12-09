/obj/machinery/smartfridge/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/smartfridge/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "Smartfridge", name)
		ui.open()

/obj/machinery/smartfridge/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list(
		"electrified" = (seconds_electrified > 0),
		"shoot_inventory" = !!shoot_inventory,
		"locked" = locked,
		"secure" = !!is_secure,
	)

	var/list/items = list()
	for(var/i in 1 to length(item_records))
		var/datum/stored_items/I = item_records[i]
		var/count = I.get_amount()
		if(count <= 0)
			continue

		var/icon_b64 = tgui_item_icon_base64(LAZYLEN(I.instances) ? I.instances[length(I.instances)] : I.item_path)

		items += list(list(
			"display_name" = capitalize(I.item_name),
			"vend" = i,
			"quantity" = count,
			"icon" = icon_b64,
		))

	data["contents"] = items
	return data

/obj/machinery/smartfridge/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("vend")
			if(is_secure && !allowed(usr) && !emagged && locked != -1 && scan_id)
				to_chat(usr, SPAN_WARNING("Access denied."))
				return FALSE
			var/index = text2num(params["index"])
			var/amount = text2num(params["amount"])
			if(!is_valid_index(index, item_records) || !isnum(amount) || amount <= 0)
				return FALSE
			var/datum/stored_items/I = item_records[index]
			if(!istype(I))
				return FALSE
			var/count = I.get_amount()
			if(count <= 0)
				return FALSE
			amount = min(round(amount), count)
			for(var/i in 1 to amount)
				I.get_product(get_turf(src))
			update_icon()
			return TRUE
