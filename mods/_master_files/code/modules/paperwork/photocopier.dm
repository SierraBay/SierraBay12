/obj/machinery/photocopier
	var/max_toner = 30

/obj/machinery/photocopier/interact(mob/user)
	tgui_interact(user)

/obj/machinery/photocopier/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/photocopier/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "Photocopier", name)
		ui.open()

/obj/machinery/photocopier/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	var/max_toner_capacity = toner <= max_toner ? max_toner : toner
	data["copyitem"] = copyitem ? copyitem.name : null
	data["copies"] = copies
	data["max_copies"] = maxcopies
	data["toner"] = toner
	data["max_toner"] = max_toner_capacity
	data["is_ai"] = istype(user, /mob/living/silicon)
	return data

/obj/machinery/photocopier/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("copy_item")
			if(!copyitem)
				return FALSE
			for(var/i in 1 to copies)
				if(toner <= 0)
					break
				if(istype(copyitem, /obj/item/paper))
					playsound(src, 'mods/newUI/sound/printer.ogg', 40)
					copy(copyitem, 1)
					sleep(15)
				else if(istype(copyitem, /obj/item/photo))
					playsound(src, 'mods/newUI/sound/printer.ogg', 40)
					photocopy(copyitem)
					sleep(15)
				else if(istype(copyitem, /obj/item/paper_bundle))
					playsound(src, 'mods/newUI/sound/printer.ogg', 40)
					var/obj/item/paper_bundle/B = bundlecopy(copyitem)
					sleep(15 * length(B.pages))
				else if(istype(copyitem, /obj/item/sample/print))
					playsound(src, 'mods/newUI/sound/printer.ogg', 40)
					fpcopy(copyitem)
					sleep(15)
				else
					to_chat(usr, SPAN_WARNING("\The [copyitem] can't be copied by \the [src]."))
					break
				use_power_oneoff(active_power_usage)
			return TRUE

		if("eject_item")
			OnRemove(usr)
			return TRUE

		if("eject_toner")
			if(!toner)
				return FALSE
			var/obj/item/device/toner/new_toner = new()
			new_toner.toner_amount = toner
			usr.put_in_hands(new_toner)
			toner = 0
			to_chat(usr, SPAN_NOTICE("You take toner out of [src]."))
			return TRUE

		if("set_count")
			var/new_count = text2num(params["copies"])
			if(isnull(new_count))
				return FALSE
			copies = clamp(round(new_count), 1, maxcopies)
			return TRUE

		if("aipic")
			if(!istype(usr, /mob/living/silicon))
				return FALSE
			if(toner < 5)
				return FALSE
			var/mob/living/silicon/temp_ai = usr
			var/obj/item/device/camera/siliconcam/camera = temp_ai.silicon_camera
			if(!camera)
				return FALSE
			var/obj/item/photo/selection = camera.selectpicture()
			if(!selection)
				return FALSE
			var/obj/item/photo/p = photocopy(selection)
			if(p.desc == "")
				p.desc += "Copied by [temp_ai.name]"
			else
				p.desc += " - Copied by [temp_ai.name]"
			toner -= 5
			sleep(15)
			return TRUE
