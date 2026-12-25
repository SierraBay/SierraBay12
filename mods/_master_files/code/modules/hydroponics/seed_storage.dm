/obj/machinery/seed_storage/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = TRUE)
	tgui_interact(user)

/obj/machinery/seed_storage/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/seed_storage/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "SeedStorage", capitalize(name))
		ui.open()

/obj/machinery/seed_storage/proc/tgui_build_binary_traits(datum/seed/seed)
	var/list/result = list()
	switch(seed.get_trait(TRAIT_CARNIVOROUS))
		if(1)
			result += list(list("label" = "Carnivorous", "tone" = "neutral"))
		if(2)
			result += list(list("label" = "Carnivorous!", "tone" = "bad"))
	switch(seed.get_trait(TRAIT_SPREAD))
		if(1)
			result += list(list("label" = "Vine", "tone" = "neutral"))
		if(2)
			result += list(list("label" = "Vine!", "tone" = "bad"))
	if("pressure" in scanner)
		if(seed.get_trait(TRAIT_LOWKPA_TOLERANCE) < 20)
			result += list(list("label" = "Low pressure tol.", "tone" = "good"))
		if(seed.get_trait(TRAIT_HIGHKPA_TOLERANCE) > 220)
			result += list(list("label" = "High pressure tol.", "tone" = "good"))
	if("temperature" in scanner)
		if(seed.get_trait(TRAIT_HEAT_TOLERANCE) > 30)
			result += list(list("label" = "Temp. tolerant", "tone" = "good"))
		else if(seed.get_trait(TRAIT_HEAT_TOLERANCE) < 10)
			result += list(list("label" = "Temp. sensitive", "tone" = "average"))
		if(seed.get_trait(TRAIT_ALTER_TEMP) > 0)
			result += list(list("label" = "Warming", "tone" = "average"))
		if(seed.get_trait(TRAIT_ALTER_TEMP) < 0)
			result += list(list("label" = "Cooling", "tone" = "info"))
	if("light" in scanner)
		if(seed.get_trait(TRAIT_LIGHT_TOLERANCE) > 10)
			result += list(list("label" = "Light tolerant", "tone" = "good"))
		else if(seed.get_trait(TRAIT_LIGHT_TOLERANCE) < 3)
			result += list(list("label" = "Light sensitive", "tone" = "average"))
	if(seed.get_trait(TRAIT_TOXINS_TOLERANCE) < 3)
		result += list(list("label" = "Toxin sensitive", "tone" = "average"))
	else if(seed.get_trait(TRAIT_TOXINS_TOLERANCE) > 6)
		result += list(list("label" = "Toxin tolerant", "tone" = "good"))
	if(seed.get_trait(TRAIT_PEST_TOLERANCE) < 3)
		result += list(list("label" = "Pest sensitive", "tone" = "average"))
	else if(seed.get_trait(TRAIT_PEST_TOLERANCE) > 6)
		result += list(list("label" = "Pest tolerant", "tone" = "good"))
	if(seed.get_trait(TRAIT_WEED_TOLERANCE) < 3)
		result += list(list("label" = "Weed sensitive", "tone" = "average"))
	else if(seed.get_trait(TRAIT_WEED_TOLERANCE) > 6)
		result += list(list("label" = "Weed tolerant", "tone" = "good"))
	if(seed.get_trait(TRAIT_PARASITE))
		result += list(list("label" = "Parasitic", "tone" = "bad"))
	if(seed.get_trait(TRAIT_BIOLUM))
		result += list(list("label" = "Bioluminescent", "tone" = "info"))
	return result

/obj/machinery/seed_storage/proc/tgui_consumption_label(enabled, value, low_cut, high_cut)
	if(!enabled)
		return "None"
	if(value < low_cut)
		return "Low"
	if(value > high_cut)
		return "High"
	return "Normal"

/obj/machinery/seed_storage/proc/tgui_serialize_pile(datum/seed_pile/pile)
	var/datum/seed/seed = pile.seed_type
	var/list/traits = list()
	if("stats" in scanner)
		traits["endurance"] = seed.get_trait(TRAIT_ENDURANCE)
		traits["yield"] = seed.get_trait(TRAIT_YIELD)
		traits["maturation"] = seed.get_trait(TRAIT_MATURATION)
		traits["production"] = seed.get_trait(TRAIT_PRODUCTION)
		traits["potency"] = seed.get_trait(TRAIT_POTENCY)
		traits["harvest"] = !!seed.get_trait(TRAIT_HARVEST_REPEAT)
	if("temperature" in scanner)
		traits["ideal_heat"] = seed.get_trait(TRAIT_IDEAL_HEAT)
	if("light" in scanner)
		traits["ideal_light"] = seed.get_trait(TRAIT_IDEAL_LIGHT)
	if("soil" in scanner)
		traits["nutrient_consumption"] = tgui_consumption_label(seed.get_trait(TRAIT_REQUIRES_NUTRIENTS), seed.get_trait(TRAIT_NUTRIENT_CONSUMPTION), 0.05, 0.2)
		traits["water_consumption"] = tgui_consumption_label(seed.get_trait(TRAIT_REQUIRES_WATER), seed.get_trait(TRAIT_WATER_CONSUMPTION), 1, 5)
	return list(
		"id" = pile.ID,
		"name" = seed.seed_name,
		"variety" = seed.uid,
		"traits" = traits,
		"binary_traits" = tgui_build_binary_traits(seed),
		"amount" = pile.amount,
	)

/obj/machinery/seed_storage/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/seeds = list()
	for(var/datum/seed_pile/pile as anything in piles)
		if(!pile?.seed_type)
			continue
		seeds += list(tgui_serialize_pile(pile))
	return list(
		"scanner" = islist(scanner) ? scanner.Copy() : list(),
		"seeds" = seeds,
	)

/obj/machinery/seed_storage/proc/tgui_find_pile(raw_id)
	var/parsed_id = istext(raw_id) ? text2num(raw_id) : raw_id
	if(!isnum(parsed_id))
		return null
	for(var/datum/seed_pile/pile as anything in piles)
		if(pile && pile.ID == parsed_id)
			return pile
	return null

/obj/machinery/seed_storage/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/datum/seed_pile/pile = tgui_find_pile(params["id"])
	if(!pile)
		return FALSE
	switch(action)
		if("vend")
			if(!length(pile.seeds))
				piles -= pile
				qdel(pile)
				return TRUE
			var/obj/item/seeds/seed_obj = pick(pile.seeds)
			if(seed_obj)
				pile.amount--
				pile.seeds -= seed_obj
				flick("[initial(icon_state)]-vend", src)
				seed_obj.dropInto(loc)
			if(pile.amount <= 0 || !length(pile.seeds))
				piles -= pile
				qdel(pile)
			add_fingerprint(ui.user)
			return TRUE
		if("purge")
			for(var/obj/item/seeds/seed_obj as anything in pile.seeds)
				qdel(seed_obj)
			pile.seeds.Cut()
			piles -= pile
			qdel(pile)
			add_fingerprint(ui.user)
			return TRUE
	return FALSE
