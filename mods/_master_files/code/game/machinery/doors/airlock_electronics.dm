/obj/item/airlock_electronics/tgui_state(mob/user)
	return GLOB.tgui_hands_state

/obj/item/airlock_electronics/brace/tgui_state(mob/user)
	return GLOB.tgui_deep_inventory_state

/obj/item/airlock_electronics/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.hands_state)
	tgui_interact(user)

/obj/item/airlock_electronics/brace/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.deep_inventory_state)
	tgui_interact(user)

/obj/item/airlock_electronics/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "AirlockElectronics", name)
		ui.open()

/obj/item/airlock_electronics/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/regions = list()
	for(var/i in ACCESS_REGION_MIN to ACCESS_REGION_MAX)
		var/list/region_ids = get_region_accesses(i)
		if(!islist(region_ids))
			continue
		var/list/accesses = list()
		for(var/j in region_ids)
			accesses += list(list(
				"name" = get_access_desc(j),
				"id" = j,
				"req" = (j in conf_access),
			))
		regions += list(list(
			"name" = get_region_accesses_name(i),
			"accesses" = accesses,
		))
	return list(
		"regions" = regions,
		"oneAccess" = !!one_access,
		"locked" = !!locked,
		"lockable" = !!lockable,
		"autoset" = !!autoset,
		"secure" = !!secure,
		"last_configurator" = last_configurator,
		"selected_count" = length(conf_access),
	)

/obj/item/airlock_electronics/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/mob/user = ui.user
	if(lockable)
		if(action == "unlock")
			if(!req_access || istype(user, /mob/living/silicon))
				locked = FALSE
				last_configurator = user.name
			else
				var/obj/item/card/id/I = user.get_active_hand()
				I = I ? I.GetIdCard() : null
				if(!istype(I, /obj/item/card/id))
					to_chat(user, SPAN_WARNING("\The [src] flashes a yellow LED near the ID scanner. Did you remember to scan your ID or PDA?"))
					return TRUE
				if(check_access(I))
					locked = FALSE
					last_configurator = I.registered_name
				else
					to_chat(user, SPAN_WARNING("\The [src] flashes a red LED near the ID scanner, indicating your access has been denied."))
					return TRUE
			return TRUE
		if(action == "lock")
			locked = TRUE
			return TRUE

	if(lockable && locked)
		return FALSE

	switch(action)
		if("clear")
			conf_access = list()
			one_access = FALSE
			return TRUE
		if("one_access")
			one_access = !one_access
			return TRUE
		if("autoset")
			autoset = !autoset
			return TRUE
		if("access")
			var/access = params["access"]
			if(!istext(access) || !(access in get_all_accesses()))
				return FALSE
			if(!(access in conf_access))
				conf_access += access
			else
				conf_access -= access
			return TRUE
	return FALSE
