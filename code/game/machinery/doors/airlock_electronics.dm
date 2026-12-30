//This file was auto-corrected by findeclaration.exe on 25.5.2012 20:42:31

/obj/item/airlock_electronics
	name = "airlock electronics"
	icon = 'icons/obj/doors/door_assembly.dmi'
	icon_state = "door_electronics"
	w_class = ITEM_SIZE_SMALL //It should be tiny! -Agouri

	matter = list(MATERIAL_STEEL = 50,MATERIAL_GLASS = 50)

	req_access = list(access_engine)

	var/secure = 0 //if set, then wires will be randomized and bolts will drop if the door is broken
	var/list/conf_access = list()
	var/one_access = 0 //if set to 1, door would receive OR instead of AND on the access restrictions.
	var/last_configurator = null
	var/locked = 1
	var/lockable = 1
	var/autoset = TRUE // Whether the door should inherit access from surrounding areas

/obj/item/airlock_electronics/attack_self(mob/user)
	if (!ishuman(user) && !istype(user,/mob/living/silicon/robot))
		return ..(user)

	ui_interact(user)


/obj/item/airlock_electronics/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.hands_state)
	tgui_interact(user)

/obj/item/airlock_electronics/ui_data()
	var/list/data = list()
	var/list/regions = list()

	for(var/i in ACCESS_REGION_MIN to ACCESS_REGION_MAX) //code/game/jobs/_access_defs.dm
		var/list/region = list()
		var/list/accesses = list()
		for(var/j in get_region_accesses(i))
			var/list/access = list()
			access["name"] = get_access_desc(j)
			access["id"] = j
			access["req"] = (j in src.conf_access)
			accesses[LIST_PRE_INC(accesses)] = access
		region["name"] = get_region_accesses_name(i)
		region["accesses"] = accesses
		regions[LIST_PRE_INC(regions)] = region
	data["regions"] = regions
	data["oneAccess"] = one_access
	data["locked"] = locked
	data["lockable"] = lockable
	data["autoset"] = autoset

	return data

/obj/item/airlock_electronics/OnTopic(mob/user, list/href_list, state)
	if(lockable)
		if(href_list["unlock"])
			if(!req_access || istype(user, /mob/living/silicon))
				locked = FALSE
				last_configurator = user.name
			else
				var/obj/item/card/id/I = user.get_active_hand()
				I = I ? I.GetIdCard() : null
				if(!istype(I, /obj/item/card/id))
					to_chat(user, SPAN_WARNING("[\src] flashes a yellow LED near the ID scanner. Did you remember to scan your ID or PDA?"))
					return TOPIC_HANDLED
				if (check_access(I))
					locked = FALSE
					last_configurator = I.registered_name
				else
					to_chat(user, SPAN_WARNING("[\src] flashes a red LED near the ID scanner, indicating your access has been denied."))
					return TOPIC_HANDLED
			return TOPIC_REFRESH
		else if(href_list["lock"])
			locked = TRUE
			return TOPIC_REFRESH

	if(href_list["clear"])
		conf_access = list()
		one_access = FALSE
		return TOPIC_REFRESH
	if(href_list["one_access"])
		one_access = !one_access
		return TOPIC_REFRESH
	if(href_list["autoset"])
		autoset = !autoset
		return TOPIC_REFRESH
	if(href_list["access"])
		var/access = href_list["access"]
		if (!(access in conf_access))
			conf_access += access
		else
			conf_access -= access
		return TOPIC_REFRESH


/obj/item/airlock_electronics/secure
	name = "secure airlock electronics"
	desc = "designed to be somewhat more resistant to hacking than standard electronics."
	origin_tech = list(TECH_DATA = 2)
	secure = TRUE

/obj/item/airlock_electronics/brace
	name = "airlock brace access circuit"
	req_access = list()
	locked = FALSE
	lockable = FALSE

/obj/item/airlock_electronics/brace/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.deep_inventory_state)
	tgui_interact(user)

/obj/item/airlock_electronics/proc/set_access(obj/object)
	if(!object.req_access)
		object.check_access()
	if(length(object.req_access))
		conf_access = list()
		for(var/entry in object.req_access)
			conf_access |= entry // This flattens the list, turning everything into AND
			// Can be reworked to have the electronics inherit a precise access set, but requires UI changes.

/obj/item/airlock_electronics/tgui_state(mob/user)
	return GLOB.tgui_hands_state

/obj/item/airlock_electronics/brace/tgui_state(mob/user)
	return GLOB.tgui_deep_inventory_state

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
