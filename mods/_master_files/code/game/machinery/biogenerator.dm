#define TGUI_BG_READY 0
#define TGUI_BG_PROCESSING 1
#define TGUI_BG_NO_BEAKER 2
#define TGUI_BG_COMPLETE 3
#define TGUI_BG_EMPTY 4

/obj/machinery/biogenerator/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/biogenerator/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/biogenerator/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "Biogenerator", capitalize(machine_name || name))
		ui.open()

/obj/machinery/biogenerator/proc/tgui_build_product_categories()
	var/list/categories = list()
	var/eff = max(1, build_eff)
	for(var/type_name in products)
		var/list/current_content = products[type_name]
		var/list/items = list()
		for(var/i in 1 to length(current_content))
			var/path = current_content[i]
			var/atom/A = path
			items += list(list(
				"product_index" = i,
				"name" = initial(A.name),
				"cost" = round(current_content[path] / eff),
			))
		categories += list(list(
			"type_name" = type_name,
			"products" = items,
		))
	return categories

/obj/machinery/biogenerator/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state_obj)
	if(QDELETED(beaker))
		beaker = null
	return list(
		"state" = state,
		"points" = round(points, 0.1),
		"ingredients" = ingredients,
		"capacity" = capacity,
		"has_beaker" = !!beaker,
		"beaker_name" = beaker ? beaker.name : null,
		"build_eff" = build_eff,
		"eat_eff" = eat_eff,
		"types" = (state == TGUI_BG_READY) ? tgui_build_product_categories() : list(),
	)

/obj/machinery/biogenerator/proc/tgui_finish_activate()
	if(QDELETED(src))
		return
	processing = 0
	state = beaker ? TGUI_BG_READY : TGUI_BG_NO_BEAKER
	update_icon()

/obj/machinery/biogenerator/proc/tgui_activate(mob/user)
	if(!user || user.stat || stat || processing || state != TGUI_BG_READY)
		return FALSE
	var/total_time = 0
	var/list/to_process = list()
	for(var/obj/item/reagent_containers/food/snacks/grown/G in contents)
		to_process += G
	for(var/obj/item/reagent_containers/food/snacks/grown/G as anything in to_process)
		total_time += 5
		ingredients = max(0, ingredients - 1)
		var/nutriment = G.reagents ? G.reagents.get_reagent_amount(/datum/reagent/nutriment) : 0
		if(nutriment < 0.1)
			points += 1
		else
			points += nutriment * 10 * eat_eff
		qdel(G)
	if(!total_time)
		state = TGUI_BG_EMPTY
		return TRUE
	processing = 1
	state = TGUI_BG_PROCESSING
	update_icon()
	playsound(src.loc, 'sound/machines/blender.ogg', 50, 1)
	use_power_oneoff(total_time * 30)
	addtimer(new Callback(src, PROC_REF(tgui_finish_activate)), (total_time + 15) / max(1, eat_eff))
	return TRUE

/obj/machinery/biogenerator/proc/tgui_finish_product(path)
	if(QDELETED(src))
		return
	processing = 0
	if(ispath(path, /atom/movable))
		var/atom/movable/result = new path
		result.dropInto(loc)
	state = TGUI_BG_COMPLETE
	update_icon()

/obj/machinery/biogenerator/proc/tgui_create_product(type_name, raw_index)
	if(processing || state != TGUI_BG_READY || !istext(type_name))
		return FALSE
	var/list/sub_products = products[type_name]
	var/idx = istext(raw_index) ? text2num(raw_index) : raw_index
	if(!islist(sub_products) || !isnum(idx))
		return FALSE
	idx = round(idx)
	if(idx < 1 || idx > length(sub_products))
		return FALSE
	var/path = sub_products[idx]
	var/cost = round(sub_products[path] / max(1, build_eff))
	if(points < cost)
		return FALSE
	points -= cost
	processing = 1
	state = TGUI_BG_PROCESSING
	update_icon()
	addtimer(new Callback(src, PROC_REF(tgui_finish_product), path), 30)
	return TRUE

/obj/machinery/biogenerator/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state_obj)
	. = ..()
	if(.)
		return
	switch(action)
		if("activate")
			return tgui_activate(ui.user)
		if("detach")
			if(processing || !beaker)
				return FALSE
			beaker.dropInto(src.loc)
			beaker = null
			state = TGUI_BG_NO_BEAKER
			update_icon()
			return TRUE
		if("create")
			return tgui_create_product(params["type"], params["product_index"])
		if("return")
			if(processing || (state != TGUI_BG_COMPLETE && state != TGUI_BG_EMPTY))
				return FALSE
			state = beaker ? TGUI_BG_READY : TGUI_BG_NO_BEAKER
			return TRUE
	return FALSE

#undef TGUI_BG_READY
#undef TGUI_BG_PROCESSING
#undef TGUI_BG_NO_BEAKER
#undef TGUI_BG_COMPLETE
#undef TGUI_BG_EMPTY
