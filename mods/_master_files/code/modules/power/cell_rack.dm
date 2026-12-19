/obj/machinery/power/smes/batteryrack/attack_ai(mob/user)
	tgui_interact(user)

/obj/machinery/power/smes/batteryrack/attack_ghost(mob/user)
	tgui_interact(user)

/obj/machinery/power/smes/batteryrack/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/power/smes/batteryrack/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/power/smes/batteryrack/use_tool(obj/item/W, mob/living/user, list/click_params)
	. = ..()
	SStgui.update_uis(src)

/obj/machinery/power/smes/batteryrack/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "CellRackPsu", "Cell Rack PSU")
		ui.open()

/obj/machinery/power/smes/batteryrack/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/cells = list()
	var/cell_index = 1
	for(var/obj/item/cell/C in internal_cells)
		cells += list(list(
			"slot" = cell_index,
			"used" = TRUE,
			"percentage" = round(C.percent(), 0.01),
		))
		cell_index++
	while(cell_index <= max_cells)
		cells += list(list(
			"slot" = cell_index,
			"used" = FALSE,
			"percentage" = 0,
		))
		cell_index++

	return list(
		"mode" = mode,
		"transfer_max" = max_transfer_rate,
		"output_load" = round(output_used),
		"input_load" = round(input_available),
		"equalise" = !!equalise,
		"cells_max" = max_cells,
		"cells_cur" = length(internal_cells),
		"cells_list" = cells,
	)

/obj/machinery/power/smes/batteryrack/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(action in list("reboot", "tryinput", "tryoutput", "input", "output"))
		return FALSE

	. = ..()
	if(.)
		return TRUE

	switch(action)
		if("disable")
			update_io(0)
			return TRUE

		if("enable")
			var/target_mode = istext(params["mode"]) ? text2num(params["mode"]) : params["mode"]
			if(!isnum(target_mode))
				return FALSE
			update_io(clamp(round(target_mode), 1, 3))
			return TRUE

		if("equalise")
			equalise = !equalise
			return TRUE

		if("ejectcell")
			var/slot_number = istext(params["slot"]) ? text2num(params["slot"]) : params["slot"]
			if(!isnum(slot_number))
				return FALSE
			slot_number = round(slot_number)
			if(slot_number < 1 || slot_number > length(internal_cells))
				return FALSE
			var/obj/item/cell/C = internal_cells[slot_number]
			C.dropInto(loc)
			internal_cells -= C
			update_icon()
			RefreshParts()
			update_maxcharge()
			return TRUE

	return FALSE
