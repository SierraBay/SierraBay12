/*
	COMBAT_EXTENDED. Состояние и жар брони деталей РИГа при осмотре блока управления
	(`mods/combat_extended/code/rig_armor.dm`). Убранные детали лежат в блоке, и иначе их не осмотреть.
*/

/obj/item/rig/examine(mob/user, distance, is_adjacent, infix = "", suffix = "")
	. = ..()
	for(var/line in ce_get_examine_lines())
		to_chat(user, line)

/obj/item/rig/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, nano_state = GLOB.inventory_state)
	var/resolved_state = (nano_state == GLOB.contained_state) ? GLOB.tgui_contained_state : GLOB.tgui_inventory_state
	tgui_interact(user, custom_state = resolved_state)

/obj/item/rig/tgui_state(mob/user)
	return GLOB.tgui_inventory_state

/obj/item/rig/tgui_interact(mob/user, datum/tgui/ui = null, datum/tgui/parent_ui = null, custom_state = null)
	if(!user)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "HardsuitController", interface_title, parent_ui)
		ui.state = custom_state || (contains(user) ? GLOB.tgui_contained_state : GLOB.tgui_inventory_state)
		ui.open()

/obj/item/rig/proc/tgui_build_modules_data()
	var/list/module_list = list()
	var/count = length(installed_modules)
	for(var/i in 1 to count)
		var/obj/item/rig_module/module = installed_modules[i]
		if(!istype(module))
			continue
		var/list/charge_list = list()
		if(islist(module.charges) && length(module.charges))
			for(var/chargetype in module.charges)
				var/datum/rig_charge/charge = module.charges[chargetype]
				charge_list += list(list(
					"caption" = "[chargetype] ([charge ? charge.charges : 0])",
					"index" = "[chargetype]",
				))
		module_list += list(list(
			"index" = i,
			"name" = module.interface_name,
			"desc" = module.interface_desc,
			"can_use" = !!module.usable,
			"can_select" = !!module.selectable,
			"can_toggle" = !!module.toggleable,
			"is_active" = !!module.active,
			"is_primary" = (selected_module == module),
			"engagecost" = module.use_power_cost * 10,
			"activecost" = module.active_power_cost * 10,
			"passivecost" = module.passive_power_cost * 10,
			"engagestring" = module.engage_string,
			"activatestring" = module.activate_string,
			"deactivatestring" = module.deactivate_string,
			"damage" = module.damage,
			"charges" = charge_list,
			"chargetype" = module.charge_selected,
		))
	return module_list

/obj/item/rig/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/valve_open = FALSE
	var/mask_connected = FALSE
	if(wearer)
		valve_open = (wearer.internal == air_supply)
		if(!wearer.internal || wearer.internal == air_supply)
			if(wearer.wear_mask && (wearer.wear_mask.item_flags & ITEM_FLAG_AIRTIGHT))
				mask_connected = TRUE
			else if(wearer.head && (wearer.head.item_flags & ITEM_FLAG_AIRTIGHT))
				mask_connected = TRUE

	var/tank_pressure = 0
	if(air_supply?.air_contents)
		tank_pressure = round(air_supply.air_contents.return_pressure())

	return list(
		"primarysystem" = selected_module ? selected_module.interface_name : null,
		"ai" = (src.loc != user),
		"unsealed" = !!canremove,
		"sealing" = !!sealing,
		"helmet" = helmet ? helmet.name : null,
		"helmet_deployed" = !!(wearer && helmet && helmet.loc == wearer),
		"gauntlets" = gloves ? gloves.name : null,
		"gauntlets_deployed" = !!(wearer && gloves && gloves.loc == wearer),
		"boots" = boots ? boots.name : null,
		"boots_deployed" = !!(wearer && boots && boots.loc == wearer),
		"chest" = chest ? chest.name : null,
		"chest_deployed" = !!(wearer && chest && chest.loc == wearer),
		"charge" = cell ? round(cell.charge, 1) : 0,
		"maxcharge" = cell ? round(cell.maxcharge, 1) : 0,
		"chargestatus" = cell ? round(cell.percent()) : 0,
		"emagged" = !!subverted,
		"coverlock" = !!locked,
		"interfacelock" = !!interface_locked,
		"aicontrol" = !!control_overridden,
		"aioverride" = !!ai_override_enabled,
		"securitycheck" = !!security_check_enabled,
		"malf" = malfunction_delay,
		"valveOpen" = valve_open,
		"maskConnected" = mask_connected,
		"tank" = !!air_supply,
		"tankPressure" = tank_pressure,
		"releasePressure" = air_supply ? round(air_supply.distribute_pressure) : 0,
		"defaultReleasePressure" = air_supply ? round(initial(air_supply.distribute_pressure)) : 0,
		"maxReleasePressure" = air_supply ? round(TANK_MAX_RELEASE_PRESSURE) : 0,
		"modules" = tgui_build_modules_data(),
	)

/obj/item/rig/proc/tgui_handle_module_act(list/params)
	var/raw_index = istext(params["index"]) ? text2num(params["index"]) : params["index"]
	if(!isnum(raw_index) || raw_index != round(raw_index))
		return FALSE
	if(raw_index < 1 || raw_index > length(installed_modules))
		return FALSE
	var/obj/item/rig_module/module = installed_modules[raw_index]
	if(!istype(module))
		return FALSE
	var/mode = params["mode"]
	if(!istext(mode))
		return FALSE
	switch(mode)
		if("activate")
			if(!module.toggleable)
				return FALSE
			module.activate()
		if("deactivate")
			if(!module.toggleable)
				return FALSE
			module.deactivate()
		if("engage")
			if(!module.usable)
				return FALSE
			module.engage()
		if("select")
			if(!module.selectable)
				return FALSE
			if(selected_module == module)
				deselect_module()
			else
				module.select()
		if("select_charge_type")
			var/charge_type = params["charge_type"]
			if(!istext(charge_type) || !islist(module.charges) || !(charge_type in module.charges))
				return FALSE
			module.charge_selected = charge_type
		else
			return FALSE
	return TRUE

/obj/item/rig/proc/tgui_handle_air_supply_act(action, list/params, mob/user)
	if(!air_supply)
		return FALSE
	if(action == "toggle_valve")
		air_supply.toggle_valve(user)
		return TRUE
	if(action == "set_release_pressure")
		var/raw = params["pressure"]
		var/new_pressure = air_supply.distribute_pressure
		if(raw == "reset")
			new_pressure = initial(air_supply.distribute_pressure)
		else if(raw == "max")
			new_pressure = TANK_MAX_RELEASE_PRESSURE
		else if(!isnull(params["delta"]))
			var/delta = istext(params["delta"]) ? text2num(params["delta"]) : params["delta"]
			if(!isnum(delta))
				return FALSE
			new_pressure += delta
		else
			var/target = istext(raw) ? text2num(raw) : raw
			if(!isnum(target))
				return FALSE
			new_pressure = target
		air_supply.distribute_pressure = clamp(round(new_pressure), 0, TANK_MAX_RELEASE_PRESSURE)
		return TRUE
	return null

/obj/item/rig/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(interface_locked || malfunction_delay > 0)
		return FALSE
	if(control_overridden && src.loc == ui.user)
		return FALSE
	if(!check_suit_access(ui.user))
		return FALSE

	var/air_result = tgui_handle_air_supply_act(action, params, ui.user)
	if(!isnull(air_result))
		return air_result

	switch(action)
		if("toggle_piece")
			var/piece = params["piece"]
			if(!(piece in list("helmet", "gauntlets", "boots", "chest")))
				return FALSE
			toggle_piece(piece, ui.user)
			return TRUE
		if("toggle_seals")
			toggle_seals(ui.user)
			return TRUE
		if("interact_module")
			return tgui_handle_module_act(params)
		if("toggle_ai_control")
			ai_override_enabled = !ai_override_enabled
			notify_ai("Synthetic suit control has been [ai_override_enabled ? "enabled" : "disabled"].")
			return TRUE
		if("toggle_suit_lock")
			if(subverted || !security_check_enabled)
				return FALSE
			locked = !locked
			return TRUE
	return FALSE
