/obj/machinery/kinetic_harvester/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	if(!harvest_from && !find_core())
		to_chat(user, SPAN_WARNING("This machine cannot locate a fusion core. Please ensure the machine is correctly configured to share a fusion plant network."))
		return
	tgui_interact(user)

/obj/machinery/kinetic_harvester/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/kinetic_harvester/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "KineticHarvester", capitalize(name))
		ui.open()

/obj/machinery/kinetic_harvester/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/extension/local_network_member/fusion = get_extension(src, /datum/extension/local_network_member)
	var/datum/local_network/plant = fusion?.get_local_network()
	var/list/mats = list()
	for(var/mat in stored)
		var/material/material = SSmaterials.get_material_by_name(mat)
		if(!material)
			continue
		var/sheets = floor(stored[mat] / (material.units_per_sheet * 1.5))
		mats += list(list(
			"material" = mat,
			"rawamount" = round(stored[mat]),
			"amount" = sheets,
			"harvest" = !!harvesting[mat],
		))
	return list(
		"id" = plant ? plant.id_tag : "unset",
		"linked" = !!(harvest_from || find_core()),
		"status" = (use_power >= POWER_USE_ACTIVE),
		"materials" = mats,
	)

/obj/machinery/kinetic_harvester/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	switch(action)
		if("remove_mat")
			var/mat = params["material"]
			if(!istext(mat) || !(mat in stored))
				return FALSE
			var/material/material = SSmaterials.get_material_by_name(mat)
			if(!material)
				return FALSE
			var/sheet_cost = material.units_per_sheet * 1.5
			var/sheets = floor(stored[mat] / sheet_cost)
			if(sheets <= 0)
				return FALSE
			material.place_sheet(loc, sheets)
			stored[mat] -= sheets * sheet_cost
			if(stored[mat] <= 0)
				stored -= mat
		if("toggle_power")
			use_power = (use_power >= POWER_USE_ACTIVE ? POWER_USE_IDLE : POWER_USE_ACTIVE)
			queue_icon_update()
		if("toggle_harvest")
			var/mat = params["material"]
			if(!istext(mat) || !SSmaterials.get_material_by_name(mat))
				return FALSE
			if(harvesting[mat])
				harvesting -= mat
			else
				harvesting[mat] = TRUE
				if(!(mat in stored))
					stored[mat] = 0
		else
			return FALSE
	add_fingerprint(ui.user)
	return TRUE
