/obj/machinery/vending/interface_interact(mob/living/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/vending/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "Vending", name)
		ui.open()

/obj/machinery/vending/tgui_static_data(mob/user)
	var/list/data = list()
	var/list/icons = list()
	for(var/key in 1 to length(product_records))
		var/datum/stored_items/vending_products/product = product_records[key]
		var/icon_b64 = tgui_item_icon_base64(LAZYLEN(product.instances) ? product.instances[length(product.instances)] : product.item_path)
		if(icon_b64)
			icons["[key]"] = icon_b64
	data["icons"] = icons
	data["ad"] = length(ads_list) ? pick(ads_list) : null
	data["currency"] = GLOB.using_map.local_currency_name_short
	return data

/obj/machinery/vending/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	data["on_vend"] = !!currently_vending
	data["vend_ready"] = !!vend_ready
	if(currently_vending)
		data["vend_product"] = list(
			"key" = "[product_records.Find(currently_vending)]",
			"name" = currently_vending.item_name,
			"price" = currently_vending.price,
		)
		data["message"] = status_message
		data["message_err"] = !!status_error
	else
		var/list/listed_products = list()
		for(var/key in 1 to length(product_records))
			var/datum/stored_items/vending_products/product = product_records[key]
			if(!(product.category & vendor_flags))
				continue
			listed_products += list(list(
				"key" = key,
				"name" = product.item_name,
				"price" = product.price,
				"color" = product.display_color,
				"amount" = product.get_amount(),
			))
		data["products"] = listed_products

	data["coin"] = coin ? coin.name : null
	data["panel"] = !!panel_open
	data["speaker"] = !shut_up
	data["is_ai"] = istype(user, /mob/living/silicon)
	return data

/obj/machinery/vending/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("remove_coin")
			if(istype(usr, /mob/living/silicon))
				return FALSE
			if(!coin)
				to_chat(usr, "There is no coin in this machine.")
				return FALSE
			coin.dropInto(loc)
			if(!usr.get_active_hand())
				usr.put_in_hands(coin)
			to_chat(usr, SPAN_NOTICE("You remove \the [coin] from \the [src]"))
			coin = null
			UpdateShowPremium(FALSE)
			return TRUE

		if("vend")
			if(!vend_ready || currently_vending)
				return FALSE
			var/key = text2num(params["key"])
			if(!is_valid_index(key, product_records))
				return FALSE
			var/datum/stored_items/vending_products/product = product_records[key]
			if(!istype(product) || !(product.category & vendor_flags))
				return FALSE
			if(product.get_amount() <= 0)
				return FALSE
			if(product.price <= 0)
				vend(product, usr)
			else if(istype(usr, /mob/living/silicon))
				to_chat(usr, SPAN_WARNING("Artificial unit recognized. Purchase canceled."))
			else
				currently_vending = product
				if(!vendor_account || vendor_account.suspended)
					status_message = "This machine is currently unable to process payments due to problems with the associated account."
					status_error = TRUE
				else
					status_message = "Please swipe a card or insert cash to pay for the item."
					status_error = FALSE
			return TRUE

		if("cancelpurchase")
			currently_vending = null
			status_message = ""
			status_error = FALSE
			return TRUE

		if("togglevoice")
			if(!panel_open)
				return FALSE
			shut_up = !shut_up
			return TRUE
