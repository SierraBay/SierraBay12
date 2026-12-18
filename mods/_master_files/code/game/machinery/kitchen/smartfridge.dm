/obj/machinery/smartfridge/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/smartfridge
	var/tgui_icon_hash

/obj/machinery/smartfridge/proc/fridge_icons(keys_only)
	var/list/icons = list()
	for(var/i in 1 to length(item_records))
		var/datum/stored_items/item = item_records[i]
		if(item.get_amount() > 0)
			var/product = LAZYLEN(item.instances) ? item.instances[length(item.instances)] : item.item_path
			icons["[i]"] = tgui_item_icon_base64(product, keys_only)
	return icons

/obj/machinery/smartfridge/tgui_static_data(mob/user)
	return list("icons" = fridge_icons(FALSE))

/obj/machinery/smartfridge/tgui_interact(mob/user, datum/tgui/ui)
	// Stock, drying and vending can reorder records or change the displayed instance.
	var/icon_hash = md5(json_encode(fridge_icons(TRUE)))
	if(icon_hash != tgui_icon_hash)
		tgui_icon_hash = icon_hash
		update_tgui_static_data_for_all_viewers()
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "Smartfridge", name)
		ui.open()

/obj/machinery/smartfridge/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list(
		"locked" = locked,
		"secure" = !!is_secure,
	)

	var/list/items = list()
	for(var/i in 1 to length(item_records))
		var/datum/stored_items/I = item_records[i]
		var/count = I.get_amount()
		if(count <= 0)
			continue

		items += list(list(
			"display_name" = capitalize(I.item_name),
			"vend" = i,
			"quantity" = count,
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
