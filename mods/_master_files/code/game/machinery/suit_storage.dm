/obj/machinery/suit_storage_unit/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/suit_storage_unit/tgui_status(mob/user, datum/tgui_state/state)
	if(!user?.client || !user.IsAdvancedToolUser())
		return STATUS_CLOSE
	return ..()

/obj/machinery/suit_storage_unit/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "SuitStorageUnit", "Suit Storage Unit")
		ui.open()

/obj/machinery/suit_storage_unit/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	data["powered"] = !!is_powered()
	data["panelopen"] = !!panelopen
	data["open"] = !!isopen
	data["locked"] = !!islocked
	data["uv"] = !!isUV
	data["superuv"] = !!issuperUV
	data["safeties"] = !!safetieson
	data["has_occupant"] = !!occupant
	data["occupant_name"] = occupant ? occupant.name : null
	data["helmet"] = helmet ? helmet.name : null
	data["suit"] = suit ? suit.name : null
	data["boots"] = boots ? boots.name : null
	data["tank"] = tank ? tank.name : null
	data["mask"] = mask ? mask.name : null
	return data

/obj/machinery/suit_storage_unit/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("toggleUV")
			toggleUV(usr)
			return TRUE
		if("togglesafeties")
			togglesafeties(usr)
			return TRUE
		if("dispense_helmet")
			dispense_helmet()
			update_icon()
			return TRUE
		if("dispense_suit")
			dispense_suit()
			update_icon()
			return TRUE
		if("dispense_boots")
			dispense_boots()
			update_icon()
			return TRUE
		if("dispense_tank")
			dispense_tank()
			update_icon()
			return TRUE
		if("dispense_mask")
			dispense_mask()
			update_icon()
			return TRUE
		if("toggle_open")
			toggle_open(usr)
			update_icon()
			return TRUE
		if("toggle_lock")
			toggle_lock(usr)
			return TRUE
		if("start_UV")
			start_UV(usr)
			update_icon()
			return TRUE
		if("eject_guy")
			eject_occupant(usr)
			update_icon()
			return TRUE
