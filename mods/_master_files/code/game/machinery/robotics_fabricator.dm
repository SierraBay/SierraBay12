/obj/machinery/robotics_fabricator/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/robotics_fabricator/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/robotics_fabricator/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "RoboticsFabricator", capitalize(machine_name || name))
		ui.open()

/obj/machinery/robotics_fabricator/proc/tgui_build_manufacturers()
	var/list/result = list()
	if(!all_robolimbs)
		return result
	for(var/limb_id in all_robolimbs)
		var/datum/robolimb/R = all_robolimbs[limb_id]
		if(!R || R.unavailable_at_fab || length(R.applies_to_part))
			continue
		result += list(list(
			"id" = limb_id,
			"company" = R.company,
		))
	return result

/obj/machinery/robotics_fabricator/proc/tgui_build_designs()
	var/list/result = list()
	if(!files?.known_designs)
		return result
	for(var/datum/design/D as anything in files.known_designs)
		if(!istype(D) || !(D.build_type & MECHFAB))
			continue
		var/list/costs = list()
		for(var/mat in D.materials)
			costs += list(list(
				"name" = capitalize(mat),
				"amount" = round(D.materials[mat] * mat_efficiency, 0.01),
			))
		result += list(list(
			"id" = "\ref[D]",
			"name" = D.name,
			"category" = D.category,
			"costs" = costs,
			"time" = get_design_time(D),
			"can_build" = !!can_build(D),
		))
	return result

/obj/machinery/robotics_fabricator/proc/tgui_build_queue()
	var/list/result = list()
	for(var/i in 2 to length(queue))
		var/datum/design/D = queue[i]
		result += list(list(
			"index" = i,
			"name" = D.name,
		))
	return result

/obj/machinery/robotics_fabricator/proc/tgui_build_materials()
	var/list/result = list()
	for(var/mat in materials)
		result += list(list(
			"id" = mat,
			"name" = capitalize(mat),
			"amount" = materials[mat],
		))
	return result

/obj/machinery/robotics_fabricator/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/design/current = length(queue) ? queue[1] : null
	var/built_percent = 0
	if(current && current.time > 0)
		built_percent = clamp(round((progress / current.time) * 100), 0, 100)
	return list(
		"machine_name" = capitalize(machine_name || name),
		"has_files" = !!files,
		"busy" = !!busy,
		"speed" = speed,
		"mat_efficiency_percent" = round(mat_efficiency * 100),
		"current" = current ? current.name : null,
		"builtperc" = built_percent,
		"queue" = tgui_build_queue(),
		"categories" = islist(categories) ? categories.Copy() : list(),
		"category" = category,
		"manufacturers" = tgui_build_manufacturers(),
		"manufacturer" = manufacturer,
		"buildable" = tgui_build_designs(),
		"materials" = tgui_build_materials(),
		"maxres" = res_max_amount,
		"sync" = sync_message,
	)

/obj/machinery/robotics_fabricator/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/mob/user = ui.user
	if(length(req_access) && !allowed(user))
		return FALSE
	switch(action)
		if("build")
			var/raw_id = params["id"]
			if(!files || !istext(raw_id) || !length(raw_id))
				return FALSE
			var/datum/design/D = locate(raw_id) in files.known_designs
			if(!istype(D) || !(D.build_type & MECHFAB))
				return FALSE
			add_to_queue(D)
		if("remove")
			var/raw_idx = istext(params["index"]) ? text2num(params["index"]) : params["index"]
			if(!isnum(raw_idx) || !length(queue))
				return FALSE
			remove_from_queue(clamp(round(raw_idx), 1, length(queue)))
		if("category")
			var/cat = params["category"]
			if(!istext(cat) || !(cat in categories))
				return FALSE
			category = cat
		if("manufacturer")
			var/mfg = params["manufacturer"]
			if(!istext(mfg) || !all_robolimbs || !(mfg in all_robolimbs))
				return FALSE
			var/datum/robolimb/R = all_robolimbs[mfg]
			if(!R || R.unavailable_at_fab || length(R.applies_to_part))
				return FALSE
			manufacturer = mfg
		if("eject")
			var/mat = params["material"]
			var/raw_amt = istext(params["amount"]) ? text2num(params["amount"]) : params["amount"]
			if(!istext(mat) || !(lowertext(mat) in materials))
				return FALSE
			if(!isnum(raw_amt) || !(raw_amt in list(-1, 0, 1, 5, 10)))
				return FALSE
			eject_materials(lowertext(mat), raw_amt)
		if("sync")
			sync()
			add_fingerprint(user)
			return TRUE
		else
			return FALSE
	sync_message = ""
	add_fingerprint(user)
	return TRUE
