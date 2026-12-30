/obj/machinery/robotics_fabricator
	name = "exosuit fabricator"
	desc = "A machine used for construction of robotics and mechs."
	icon = 'icons/obj/machines/fabricators/robotics_fabricator.dmi'
	icon_state = "fab"
	density = TRUE
	anchored = TRUE
	idle_power_usage = 20
	active_power_usage = 5000
	req_access = list(access_robotics)
	base_type = /obj/machinery/robotics_fabricator
	construct_state = /singleton/machine_construction/default/panel_closed
	uncreated_component_parts = null
	stat_immune = 0

	machine_name = "exosuit fabricator"
	machine_desc = "A heavy-duty fabricator that can produce parts for exosuits and robots."

	var/speed = 1
	var/mat_efficiency = 1
	var/list/materials = list(MATERIAL_STEEL = 0, MATERIAL_ALUMINIUM = 0, MATERIAL_PLASTIC = 0, MATERIAL_GLASS = 0, MATERIAL_GOLD = 0, MATERIAL_SILVER = 0, MATERIAL_PHORON = 0, MATERIAL_URANIUM = 0, MATERIAL_DIAMOND = 0)
	var/res_max_amount = 200000

	var/datum/research/files
	var/list/datum/design/queue = list()
	var/progress = 0
	var/busy = 0

	var/list/categories = list()
	var/category = null
	var/manufacturer = null
	var/sync_message = ""

/* [SIERRA-REMOVE] - MODPACK_RND
/obj/machinery/robotics_fabricator/Initialize()
	files = new /datum/research(src) //Setup the research data holder.
	manufacturer = basic_robolimb.company
	update_categories()
	. = ..()
*/
/obj/machinery/robotics_fabricator/Process()
	if(stat)
		return
	if(busy)
		update_use_power(POWER_USE_ACTIVE)
		progress += speed
		check_build()
	else
		update_use_power(POWER_USE_IDLE)
	update_icon()

/obj/machinery/robotics_fabricator/on_update_icon()
	ClearOverlays()
	if(panel_open)
		AddOverlays("[icon_state]_panel")
	if(is_powered())
		if (busy)
			AddOverlays(emissive_appearance(icon, "[icon_state]_lights_working"))
			AddOverlays("[icon_state]_lights_working")
		else
			AddOverlays(emissive_appearance(icon, "[icon_state]_lights"))
			AddOverlays("[icon_state]_lights")

/obj/machinery/robotics_fabricator/dismantle()
	for(var/f in materials)
		eject_materials(f, -1)
	..()

/obj/machinery/robotics_fabricator/RefreshParts()
	res_max_amount = 100000 * total_component_rating_of_type(/obj/item/stock_parts/matter_bin)

	var/T = clamp(total_component_rating_of_type(/obj/item/stock_parts/manipulator), 0, 4)
	mat_efficiency = 1 - (T - 1) / 4 // 1 -> 0.5

	T += total_component_rating_of_type(/obj/item/stock_parts/micro_laser)// Not resetting T is intended; speed is affected by both
	speed = T / 2 // 1 -> 3

/obj/machinery/robotics_fabricator/interface_interact(mob/user)
	ui_interact(user)
	return TRUE

/obj/machinery/robotics_fabricator/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)
/* [SIERRA-REMOVE] - MODPACK_RND
/obj/machinery/robotics_fabricator/Topic(href, href_list)
	if(..())
		return

	//[SIERRA-EDIT] - MODPACK_RND
	if(href_list["build"])
		var/datum/design/D = locate(href_list["build"]) in files.known_designs
		if(D)
			add_to_queue(D)

	if(href_list["remove"])
		var/num = text2num(href_list["remove"])
		if(num)
			num = clamp(num, 1,LAZYLEN(queue))
			remove_from_queue(num)
		//[/SIERRA-EDIT] - MODPACK_RND

	if(href_list["category"])
		if(href_list["category"] in categories)
			category = href_list["category"]

	if(href_list["manufacturer"])
		if(href_list["manufacturer"] in all_robolimbs)
			manufacturer = href_list["manufacturer"]

	if(href_list["eject"])
		eject_materials(href_list["eject"], text2num(href_list["amount"]))

	if(href_list["sync"])
		sync()
	else
		sync_message = ""

	return 1
*/
/obj/machinery/robotics_fabricator/components_are_accessible(path)
	return !busy && ..()

/obj/machinery/robotics_fabricator/cannot_transition_to(state_path)
	if(busy)
		return SPAN_NOTICE("\The [src] is busy. Please wait for completion of previous operation.")
	return ..()
/*	[SIERRA-REMOVE] - MODPACK_RND
/obj/machinery/robotics_fabricator/use_tool(obj/item/I, mob/living/user, list/click_params)
	if(busy)
		to_chat(user, SPAN_NOTICE("\The [src] is busy. Please wait for completion of previous operation."))
		return TRUE
	if(!istype(I, /obj/item/stack/material))
		return ..()

	var/obj/item/stack/material/stack = I
	var/material = stack.material.name
	var/stack_singular = "[stack.material.use_name] [stack.material.sheet_singular_name]" // eg "steel sheet", "wood plank"
	var/stack_plural = "[stack.material.use_name] [stack.material.sheet_plural_name]" // eg "steel sheets", "wood planks"
	var/amnt = stack.perunit

	if(stack.uses_charge)
		return

	if(!(material in materials))
		to_chat(user, SPAN_WARNING("\The [src] does not accept [stack_plural]!"))
		return TRUE

	if(materials[material] + amnt <= res_max_amount)
		if(stack && stack.can_use(1))
			var/count = 0
			AddOverlays("fab-load-metal")
			spawn(10)
				CutOverlays("fab-load-metal")
			while(materials[material] + amnt <= res_max_amount && stack.amount >= 1)
				materials[material] += amnt
				stack.use(1)
				count++
			to_chat(user, "You insert [count] [count==1 ? stack_singular : stack_plural] into the fabricator.")// 0 steel sheets, 1 steel sheet, 2 steel sheets, etc

			update_busy()
	else
		to_chat(user, "The fabricator cannot hold more [stack_plural].")// use the plural form even if the given sheet is singular
	return TRUE
*/

/obj/machinery/robotics_fabricator/emag_act(remaining_charges, mob/user)
	if (emagged)
		to_chat(user, SPAN_WARNING("No records in user DB."))
		return
	emagged = TRUE
	req_access.Cut()
	to_chat(user, SPAN_NOTICE("User DB truncated; defaulting to open access."))
	return 1

/obj/machinery/robotics_fabricator/proc/update_busy()
	if(length(queue))
		if(can_build(queue[1]))
			busy = 1
		else
			busy = 0
	else
		busy = 0

/obj/machinery/robotics_fabricator/proc/add_to_queue(datum/design/D)
	queue += D
	update_busy()

/obj/machinery/robotics_fabricator/proc/remove_from_queue(index)
	if(index == 1)
		progress = 0
	if (length(queue) >= index)
		queue.Cut(index, index + 1)
	update_busy()

/obj/machinery/robotics_fabricator/proc/can_build(datum/design/D)
	for(var/M in D.materials)
	//[SIERRA-EDIT] - MODPACK_RND
		if(materials[M] < D.materials[M] * mat_efficiency)
	//[/SIERRA-EDIT] - MODPACK_RND
			return 0
	return 1

/obj/machinery/robotics_fabricator/proc/check_build()
	if(!length(queue))
		progress = 0
		return
	var/datum/design/D = queue[1]
	if(!can_build(D))
		progress = 0
		return
	if(D.time > progress)
		return
	for(var/M in D.materials)
		materials[M] = max(0, materials[M] - D.materials[M] * mat_efficiency)
	if(D.build_path)
		var/obj/new_item = D.Fabricate(loc, src)
		visible_message("\The [src] pings, indicating that \the [D] is complete.", "You hear a ping.")
		if(mat_efficiency != 1)
			if(new_item.matter && length(new_item.matter) > 0)
				for(var/i in new_item.matter)
					new_item.matter[i] = new_item.matter[i] * mat_efficiency
	remove_from_queue(1)

/obj/machinery/robotics_fabricator/proc/get_queue_names()
	. = list()
//[SIERRA-ADD] - MODPACK_RND
	for(var/i = 2 to length(queue))
		var/datum/design/D = queue[i]
		. += D.name

/obj/machinery/robotics_fabricator/proc/get_build_options()
	. = list()
	for(var/i in (files ? files.known_designs : list()))
		var/datum/design/D = i
		if(!(D.build_type & MECHFAB))
			continue
		. += list(list("name" = D.name, "id" = "\ref[D]", "category" = D.category, "resourses" = get_design_resourses(D), "time" = get_design_time(D)))
//[/SIERRA-ADD] - MODPACK_RND

/obj/machinery/robotics_fabricator/proc/get_design_resourses(datum/design/D)
	var/list/F = list()
	for(var/T in D.materials)
		F += "[capitalize(T)]: [D.materials[T] * mat_efficiency]"
	return english_list(F, and_text = ", ")

/obj/machinery/robotics_fabricator/proc/get_design_time(datum/design/D)
	if (speed == 0)
		return "INFINITE"

	return time2text(round(10 * D.time / speed), "mm:ss")

/obj/machinery/robotics_fabricator/proc/update_categories()
	categories = list()
	for(var/datum/design/D in (files ? files.known_designs : list()))
		if(!D.build_path || !(D.build_type & MECHFAB))
			continue
		categories |= D.category
//	if(!category || !(category in categories))
//		category = categories[1]

/obj/machinery/robotics_fabricator/proc/get_materials()
	. = list()
	for(var/T in materials)
		. += list(list("mat" = capitalize(T), "amt" = materials[T]))

/obj/machinery/robotics_fabricator/proc/eject_materials(material, amount) // 0 amount = 0 means ejecting a full stack; -1 means eject everything
	var/recursive = amount == -1 ? 1 : 0
	material = lowertext(material)
	var/mattype
	switch(material)
		if(MATERIAL_STEEL)
			mattype = /obj/item/stack/material/steel
		//[SIERRA-ADD] - Mechs-by-Shegar
		if(MATERIAL_PLASTEEL)
			mattype = /obj/item/stack/material/plasteel
		//[SIERRA-ADD]
		if(MATERIAL_GLASS)
			mattype = /obj/item/stack/material/glass
		if(MATERIAL_ALUMINIUM)
			mattype = /obj/item/stack/material/aluminium
		if(MATERIAL_PLASTIC)
			mattype = /obj/item/stack/material/plastic
		if(MATERIAL_GOLD)
			mattype = /obj/item/stack/material/gold
		if(MATERIAL_SILVER)
			mattype = /obj/item/stack/material/silver
		if(MATERIAL_DIAMOND)
			mattype = /obj/item/stack/material/diamond
		if(MATERIAL_PHORON)
			mattype = /obj/item/stack/material/phoron
		if(MATERIAL_URANIUM)
			mattype = /obj/item/stack/material/uranium
		else
			return
	var/obj/item/stack/material/S = new mattype(loc)
	if(amount <= 0)
		amount = S.max_amount
	var/ejected = min(round(materials[material] / S.perunit), amount)
	S.amount = min(ejected, amount)
	if(S.amount <= 0)
		qdel(S)
		return
	materials[material] -= ejected * S.perunit
	if(recursive && materials[material] >= S.perunit)
		eject_materials(material, -1)
	update_busy()

/obj/machinery/robotics_fabricator/proc/sync()
	sync_message = "Error: no console found."
	for(var/obj/machinery/computer/rdconsole/RDC in get_area_all_atoms(get_area(src)))
		if(!RDC.get_server())
			continue
//[SIERRA-EDIT] - MODPACK_RND
		files = RDC.get_server_files()
	sync_message = "Sync complete."
	update_categories()
//[/SIERRA-EDIT] - MODPACK_RND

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
