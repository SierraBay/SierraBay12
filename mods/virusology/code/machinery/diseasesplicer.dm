/obj/machinery/computer/diseasesplicer
	name = "disease splicer"
	icon = 'icons/obj/machines/computer.dmi'
	icon_keyboard = "med_key"
	icon_screen = "crew"

	var/datum/disease2/effect/memorybank = null
	var/list/species_buffer = null
	var/analysed = 0
	var/obj/item/virusdish/dish = null
	var/burning = 0
	var/splicing = 0
	var/scanning = 0

/obj/machinery/computer/diseasesplicer/use_tool(obj/item/I, mob/living/user, list/click_params)
	. = ..()
	if(isScrewdriver(I))
		return ..(I,user)

	if(istype(I,/obj/item/virusdish))
		if (dish)
			to_chat(user, "\The [src] is already loaded.")
			return
		if(!user.unEquip(I, src))
			return
		dish = I
		SStgui.update_uis(src)

	if(istype(I,/obj/item/diseasedisk))
		to_chat(user, "You upload the contents of the disk onto the buffer.")
		var/obj/item/diseasedisk/disk = I
		memorybank = disk.effect
		species_buffer = disk.species
		analysed = disk.analysed
		SStgui.update_uis(src)

	src.attack_hand(user)

/obj/machinery/computer/diseasesplicer/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/computer/diseasesplicer/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/computer/diseasesplicer/Process()
	if(stat & (MACHINE_STAT_NOPOWER|MACHINE_IS_BROKEN(src)))
		return

	if(scanning)
		scanning -= 1
		if(!scanning)
			ping("\The [src] pings, \"Analysis complete.\"")
		SStgui.update_uis(src)
	if(splicing)
		splicing -= 1
		if(!splicing)
			ping("\The [src] pings, \"Splicing operation complete.\"")
		SStgui.update_uis(src)
	if(burning)
		burning -= 1
		if(!burning)
			var/obj/item/diseasedisk/d = new /obj/item/diseasedisk(src.loc)
			d.analysed = analysed
			if(analysed)
				if (memorybank)
					d.SetName("[memorybank.name] GNA disk (Stage: [memorybank.stage])")
					d.effect = memorybank
				else if (species_buffer)
					d.SetName("[jointext(species_buffer, ", ")] GNA disk")
					d.species = species_buffer
			else
				if (memorybank)
					d.SetName("Unknown GNA disk (Stage: [memorybank.stage])")
					d.effect = memorybank
				else if (species_buffer)
					d.SetName("Unknown Species GNA disk")
					d.species = species_buffer

			ping("\The [src] pings, \"Backup disk saved.\"")
		SStgui.update_uis(src)

	if((scanning || splicing || burning) && dish && dish.virus2)
		infect_nearby(dish.virus2, 80)

/obj/machinery/computer/diseasesplicer/OnTopic(mob/user, href_list)
	operator_skill = user.get_skill_value(core_skill)
	if (href_list["close"])
		SSnano.close_user_uis(user, src, "main")
		return TOPIC_HANDLED

	if (href_list["grab"])
		if (dish)
			memorybank = locate(href_list["grab"])
			species_buffer = null
			analysed = dish.analysed
			dish = null
			scanning = 10
		return TOPIC_REFRESH

	if (href_list["affected_species"])
		if (dish)
			memorybank = null
			species_buffer = dish.virus2.affected_species
			analysed = dish.analysed
			dish = null
			scanning = 10
		return TOPIC_REFRESH

	if(href_list["eject"])
		if (dish)
			dish.dropInto(loc)
			dish = null
		return TOPIC_REFRESH

	if(href_list["splice"])
		if(dish)
			var/target = text2num(href_list["splice"]) // target = 1+ for effects, -1 for species
			if(memorybank && target > 0)
				if(target < memorybank.stage)
					return // too powerful, catching this for href exploit prevention

				var/datum/disease2/effect/target_effect
				var/list/illegal_types = list()
				for(var/datum/disease2/effect/e in dish.virus2.effects)
					if(e.stage == target)
						target_effect = e
					if(!e.allow_multiple)
						illegal_types += e.type
				if(memorybank.type in illegal_types)
					to_chat(user, "<span class='warning'>Virus DNA can't hold more than one [memorybank]</span>")
					return 1
				dish.virus2.effects -= target_effect
				dish.virus2.effects += memorybank
				qdel(target_effect)

			else if(species_buffer && target == -1)
				dish.virus2.affected_species = species_buffer

			else
				return TOPIC_HANDLED

			splicing = 10
			dish.virus2.uniqueID = rand(0,10000)
		return TOPIC_REFRESH

	if(href_list["disk"])
		burning = 10
		return TOPIC_REFRESH

/obj/machinery/computer/diseasesplicer/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/computer/diseasesplicer/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "DiseaseSplicer", "Disease Splicer")
		ui.open()

/obj/machinery/computer/diseasesplicer/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/busy = splicing ? "Splicing..." : (scanning ? "Scanning..." : (burning ? "Copying data to disk..." : null))
	var/busy_remaining = splicing ? splicing : (scanning ? scanning : (burning ? burning : 0))

	var/list/data = list(
		"dish_inserted" = !!dish,
		"has_virus" = !!(dish && dish.virus2),
		"growth" = dish ? min(dish.growth, 100) : 0,
		"analysed" = !!(dish && dish.analysed),
		"affected_species" = null,
		"buffer" = null,
		"species_buffer" = null,
		"busy" = busy,
		"busy_remaining" = busy_remaining,
		"busy_total" = busy ? 10 : 0,
		"effects" = list(),
		"info" = null,
	)

	if(memorybank)
		data["buffer"] = list(
			"name" = analysed ? memorybank.name : "Unknown Symptom",
			"stage" = memorybank.stage,
		)
	if(species_buffer)
		data["species_buffer"] = analysed ? jointext(species_buffer, ", ") : "Unknown Species"

	if(busy)
		return data

	if(!dish)
		data["info"] = "No dish loaded."
		return data

	if(!dish.virus2)
		data["info"] = "No virus detected."
		return data

	if(dish.virus2.affected_species)
		data["affected_species"] = dish.analysed ? jointext(dish.virus2.affected_species, ", ") : "Unknown"

	if(dish.growth < 50)
		data["info"] = "Insufficient cell growth for gene splicing."
		return data

	var/list/effects = list()
	for(var/datum/disease2/effect/e in dish.virus2.effects)
		effects += list(list(
			"name" = dish.analysed ? e.name : "Unknown",
			"stage" = e.stage,
			"badness" = e.badness,
			"reference" = "\ref[e]",
		))
	data["effects"] = effects

	return data

/obj/machinery/computer/diseasesplicer/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(splicing || scanning || burning)
		return FALSE

	var/mob/user = ui.user
	operator_skill = user.get_skill_value(core_skill)

	switch(action)
		if("grab")
			if(!dish || !dish.virus2 || dish.growth < 50)
				return FALSE
			var/ref = params["ref"]
			if(!istext(ref) || !length(ref))
				return FALSE
			var/datum/disease2/effect/target_effect = null
			for(var/datum/disease2/effect/e in dish.virus2.effects)
				if("\ref[e]" == ref)
					target_effect = e
					break
			if(!istype(target_effect))
				return FALSE
			memorybank = target_effect
			species_buffer = null
			analysed = dish.analysed
			// Preserve original reverse-engineering behavior (clears dish reference without silent qdel).
			dish = null
			scanning = 10
			return TRUE

		if("affected_species")
			if(!dish || !dish.virus2 || dish.growth < 50 || !dish.virus2.affected_species)
				return FALSE
			memorybank = null
			species_buffer = dish.virus2.affected_species
			analysed = dish.analysed
			dish = null
			scanning = 10
			return TRUE

		if("eject")
			if(!dish)
				return FALSE
			dish.dropInto(loc)
			dish = null
			return TRUE

		if("splice")
			if(!dish || !dish.virus2 || dish.growth < 50)
				return FALSE
			var/raw_target = params["target"]
			var/target = isnum(raw_target) ? raw_target : text2num(raw_target)
			if(!isnum(target))
				return FALSE
			target = round(target)

			if(memorybank && (target in list(1, 2, 3, 4)))
				if(target < memorybank.stage)
					return FALSE
				var/datum/disease2/effect/target_effect = null
				var/list/illegal_types = list()
				for(var/datum/disease2/effect/e in dish.virus2.effects)
					if(e.stage == target)
						target_effect = e
					if(!e.allow_multiple)
						illegal_types += e.type
				if(memorybank.type in illegal_types)
					to_chat(user, SPAN_WARNING("Virus DNA can't hold more than one [memorybank]"))
					return FALSE
				dish.virus2.effects -= target_effect
				dish.virus2.effects += memorybank
				qdel(target_effect)
			else if(species_buffer && target == -1)
				dish.virus2.affected_species = species_buffer
			else
				return FALSE

			splicing = 10
			dish.virus2.uniqueID = rand(0, 10000)
			return TRUE

		if("disk")
			if(!memorybank && !species_buffer)
				return FALSE
			burning = 10
			return TRUE

	return FALSE
