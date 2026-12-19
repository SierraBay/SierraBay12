/obj/machinery/lapvend/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/lapvend/tgui_status(mob/user, datum/tgui_state/state)
	if(inoperable() || GET_FLAGS(stat, MACHINE_STAT_MAINT))
		return STATUS_CLOSE
	return ..()

/obj/machinery/lapvend/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "ComputerVendor", "Personal Computer Vendor")
		ui.open()

/obj/machinery/lapvend/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	data["state"] = src.state
	data["devtype"] = devtype
	data["totalprice"] = total_price
	data["currency"] = GLOB.using_map.local_currency_name_short
	if(src.state == 1)
		data["hw_battery"] = dev_battery
		data["hw_disk"] = dev_disk
		data["hw_netcard"] = dev_netcard
		data["hw_tesla"] = dev_tesla
		data["hw_nanoprint"] = dev_nanoprint
		data["hw_card"] = dev_card
		data["hw_cpu"] = dev_cpu
		data["hw_aislot"] = dev_aislot
	return data

/obj/machinery/lapvend/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("pick_device")
			if(src.state)
				return FALSE
			var/picked = text2num(params["device"])
			if(!(picked in list(1, 2)))
				return FALSE
			devtype = picked
			src.state = 1
			fabricate_and_recalc_price(0)
			return TRUE

		if("clean_order")
			reset_order()
			return TRUE

	if(src.state != 1 || !devtype)
		return FALSE

	switch(action)
		if("confirm_order")
			src.state = 2
			fabricate_and_recalc_price(0)
			return TRUE
		if("hw_cpu")
			var/val = text2num(params["val"])
			if(!(val in list(1, 2)))
				return FALSE
			dev_cpu = val
			fabricate_and_recalc_price(0)
			return TRUE
		if("hw_battery")
			var/val = text2num(params["val"])
			if(!(val in list(1, 2, 3)))
				return FALSE
			dev_battery = val
			fabricate_and_recalc_price(0)
			return TRUE
		if("hw_disk")
			var/val = text2num(params["val"])
			if(!(val in list(1, 2, 3)))
				return FALSE
			dev_disk = val
			fabricate_and_recalc_price(0)
			return TRUE
		if("hw_netcard")
			var/val = text2num(params["val"])
			if(!(val in list(0, 1, 2)))
				return FALSE
			dev_netcard = val
			fabricate_and_recalc_price(0)
			return TRUE
		if("hw_tesla")
			var/val = text2num(params["val"])
			if(!(val in list(0, 1)))
				return FALSE
			dev_tesla = val
			fabricate_and_recalc_price(0)
			return TRUE
		if("hw_nanoprint")
			var/val = text2num(params["val"])
			if(!(val in list(0, 1)))
				return FALSE
			dev_nanoprint = val
			fabricate_and_recalc_price(0)
			return TRUE
		if("hw_card")
			var/val = text2num(params["val"])
			if(!(val in list(0, 1)))
				return FALSE
			dev_card = val
			fabricate_and_recalc_price(0)
			return TRUE
		if("hw_aislot")
			var/val = text2num(params["val"])
			if(!(val in list(0, 1)))
				return FALSE
			dev_aislot = val
			fabricate_and_recalc_price(0)
			return TRUE

/obj/machinery/lapvend/use_tool(obj/item/W, mob/living/user, list/click_params)
	. = ..()
	if(.)
		SStgui.update_uis(src)
