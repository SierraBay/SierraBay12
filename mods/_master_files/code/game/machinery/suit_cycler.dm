/obj/machinery/suit_cycler/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/suit_cycler/interact(mob/user)
	tgui_interact(user)

/obj/machinery/suit_cycler/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "SuitCycler", name)
		ui.open()

/obj/machinery/suit_cycler/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	var/list/departments = list()
	for(var/singleton/item_modifier/mod as anything in available_modifications)
		departments += mod.name

	data["model_text"] = model_text
	data["active"] = !!active
	data["locked"] = !!locked
	data["safeties"] = !!safeties
	data["emagged"] = !!emagged
	data["can_repair"] = !!can_repair
	data["radiation_level"] = radiation_level
	data["max_radiation_level"] = emagged ? 5 : 3
	data["target_department"] = target_modification ? target_modification.name : null
	data["target_species"] = target_species
	data["departments"] = departments
	data["species"] = species.Copy()

	data["helmet"] = helmet ? helmet.name : null
	data["suit"] = suit ? suit.name : null
	data["suit_damage"] = (suit && istype(suit)) ? round(suit.damage) : 0
	data["has_occupant"] = !!occupant
	data["occupant_name"] = occupant ? occupant.name : null
	return data

/obj/machinery/suit_cycler/proc/finish_repair_job()
	repair_suit()
	finished_job()

/obj/machinery/suit_cycler/proc/finish_paintjob()
	apply_paintjob()
	finished_job()

/obj/machinery/suit_cycler/proc/decontaminate_stored_items()
	if(helmet)
		if(radiation_level > 2)
			helmet.decontaminate()
		if(radiation_level > 1)
			helmet.clean_blood()
	if(suit)
		if(radiation_level > 2)
			suit.decontaminate()
		if(radiation_level > 1)
			suit.clean_blood()

/obj/machinery/suit_cycler/finished_job()
	. = ..()
	SStgui.update_uis(src)

/obj/machinery/suit_cycler/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	if(active)
		return FALSE

	switch(action)
		if("toggle_lock")
			if(allowed(usr))
				locked = !locked
				to_chat(usr, SPAN_NOTICE("You [locked ? "lock" : "unlock"] \the [src]."))
			else
				FEEDBACK_ACCESS_DENIED(usr, src)
			return TRUE
		if("eject_occupant")
			eject_occupant(usr)
			return TRUE

	if(locked)
		return FALSE

	switch(action)
		if("eject_suit")
			if(!suit)
				return FALSE
			suit.dropInto(loc)
			suit = null
			return TRUE
		if("eject_helmet")
			if(!helmet)
				return FALSE
			helmet.dropInto(loc)
			helmet = null
			return TRUE
		if("select_department")
			var/chosen_name = params["department"]
			for(var/singleton/item_modifier/mod as anything in available_modifications)
				if(mod.name == chosen_name)
					target_modification = mod
					return TRUE
			return FALSE
		if("select_species")
			var/chosen_species = params["species"]
			if(chosen_species in species)
				target_species = chosen_species
				return TRUE
			return FALSE
		if("select_rad_level")
			var/level = text2num(params["level"])
			var/max_level = emagged ? 5 : 3
			if(isnull(level))
				return FALSE
			radiation_level = clamp(round(level), 1, max_level)
			return TRUE
		if("repair_suit")
			if(!suit || !can_repair)
				return FALSE
			active = TRUE
			addtimer(new Callback(src, PROC_REF(finish_repair_job)), 10 SECONDS)
			return TRUE
		if("apply_paintjob")
			if(!suit && !helmet)
				return FALSE
			active = TRUE
			addtimer(new Callback(src, PROC_REF(finish_paintjob)), 10 SECONDS)
			return TRUE
		if("toggle_safeties")
			if(!emagged)
				return FALSE
			safeties = !safeties
			return TRUE
		if("begin_decontamination")
			if(safeties && occupant)
				to_chat(usr, SPAN_DANGER("The cycler has detected an occupant. Please remove the occupant before commencing the decontamination cycle."))
				return FALSE
			active = TRUE
			irradiating = 10
			addtimer(new Callback(src, PROC_REF(decontaminate_stored_items)), 1 SECOND)
			return TRUE
