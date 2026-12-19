/obj/item/tank/attack_self(mob/user)
	add_fingerprint(user)
	if(!air_contents)
		return
	tgui_interact(user)
	if(proxyassembly?.assembly)
		proxyassembly.assembly.attack_self(user)

/obj/item/tank/tgui_state(mob/user)
	return GLOB.tgui_deep_inventory_state

/obj/item/tank/tgui_status(mob/user, datum/tgui_state/state)
	if(!user?.client || !air_contents)
		return STATUS_CLOSE
	return ..()

/obj/item/tank/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "Tank", name)
		ui.open()

/obj/item/tank/proc/get_tank_holder()
	if(istype(loc, /obj/item/rig))
		var/obj/item/rig/R = loc
		if(istype(R.loc, /mob/living/carbon))
			return R.loc
		return null
	if(istype(loc, /mob/living/carbon))
		return loc
	return null

/obj/item/tank/proc/is_mask_connected(mob/living/carbon/location)
	if(!istype(location))
		return FALSE
	var/can_connect = FALSE
	if(location.internal == src)
		can_connect = TRUE
	else if(!location.internal && ((src in location) || (istype(loc, /obj/item/rig) && (loc in location))))
		can_connect = TRUE
	if(!can_connect)
		return FALSE
	if(location.wear_mask && (location.wear_mask.item_flags & ITEM_FLAG_AIRTIGHT))
		return TRUE
	if(istype(location, /mob/living/carbon/human))
		var/mob/living/carbon/human/H = location
		if(H.head && (H.head.item_flags & ITEM_FLAG_AIRTIGHT))
			return TRUE
	return FALSE

/obj/item/tank/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/mob/living/carbon/location = get_tank_holder()
	var/list/data = list()
	data["tankPressure"] = round(air_contents ? air_contents.return_pressure() : 0)
	data["releasePressure"] = round(distribute_pressure ? distribute_pressure : 0)
	data["defaultReleasePressure"] = round(initial(distribute_pressure))
	data["maxReleasePressure"] = round(TANK_MAX_RELEASE_PRESSURE)
	data["leakPressure"] = TANK_LEAK_PRESSURE
	data["fragmentPressure"] = TANK_FRAGMENT_PRESSURE
	data["valveOpen"] = istype(location) && (location.internal == src)
	data["maskConnected"] = is_mask_connected(location)
	return data

/obj/item/tank/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("pressure")
			var/new_pressure = distribute_pressure
			if(params["pressure"] == "reset")
				new_pressure = initial(distribute_pressure)
			else if(params["pressure"] == "max")
				new_pressure = TANK_MAX_RELEASE_PRESSURE
			else if(!isnull(params["delta"]))
				var/delta = text2num(params["delta"])
				if(isnull(delta))
					return FALSE
				new_pressure += delta
			else if(!isnull(params["pressure"]))
				var/target = text2num(params["pressure"])
				if(isnull(target))
					return FALSE
				new_pressure = target
			else
				return FALSE
			distribute_pressure = clamp(round(new_pressure), 0, TANK_MAX_RELEASE_PRESSURE)
			return TRUE
		if("valve")
			toggle_valve(usr)
			return TRUE
