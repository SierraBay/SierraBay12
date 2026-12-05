/obj/machinery/chemical_dispenser/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/chemical_dispenser/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "ChemDispenser", ui_title)
		ui.open()

/obj/machinery/chemical_dispenser/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list(
		"amount" = amount,
		"isBeakerLoaded" = !!container,
		"glass" = !!accept_drinking,
		"beakerCurrentVolume" = container?.reagents ? round(container.reagents.total_volume, 0.01) : null,
		"beakerMaxVolume" = container?.reagents ? round(container.reagents.maximum_volume, 0.01) : null,
	)

	var/list/beaker_contents = list()
	if(container && container.reagents && length(container.reagents.reagent_list))
		for(var/datum/reagent/R in container.reagents.reagent_list)
			beaker_contents += list(list(
				"name" = R.name,
				"volume" = round(R.volume, 0.01),
				"color" = R.color,
			))
	data["beakerContents"] = beaker_contents

	var/list/chemicals = list()
	for(var/label in cartridges)
		var/obj/item/reagent_containers/chem_disp_cartridge/C = cartridges[label]
		if(!istype(C))
			continue
		var/vol = C.reagents ? C.reagents.total_volume : 0
		chemicals += list(list(
			"label" = label,
			"amount" = round(vol, 0.1),
			"max" = round(C.volume),
			"color" = (vol > 0 && C.reagents) ? C.reagents.get_color() : null,
		))
	data["chemicals"] = chemicals

	return data

/obj/machinery/chemical_dispenser/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("amount")
			var/target = params["target"]
			if(istext(target))
				target = text2num(target)
			if(!isnum(target))
				return FALSE
			amount = clamp(round(target, 1), 0, 120)
			return TRUE
		if("dispense")
			var/label = params["label"]
			if(!label || !cartridges[label] || !container || !container.is_open_container())
				return FALSE
			var/obj/item/reagent_containers/chem_disp_cartridge/C = cartridges[label]
			if(!istype(C) || !C.reagents)
				return FALSE
			var/mult = 1 + (-0.5 + round(rand(), 0.1)) * (usr.skill_fail_chance(core_skill, 0.3, SKILL_TRAINED))
			C.reagents.trans_to(container, amount * mult)
			var/contaminants_left = rand(0, max(SKILL_TRAINED - usr.get_skill_value(core_skill), 0)) * can_contaminate
			var/list/choices = cartridges.Copy()
			while(length(choices) && contaminants_left)
				var/chosen_label = pick_n_take(choices)
				var/obj/item/reagent_containers/chem_disp_cartridge/choice = cartridges[chosen_label]
				if(choice == C || !istype(choice) || !choice.reagents)
					continue
				choice.reagents.trans_to(container, round(rand() * amount / 5, 0.1))
				contaminants_left--
			return TRUE
		if("eject")
			if(!container)
				return FALSE
			eject_beaker(usr)
			return TRUE
