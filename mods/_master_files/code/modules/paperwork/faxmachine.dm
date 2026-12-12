/obj/machinery/photocopier/faxmachine/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/photocopier/faxmachine/interact(mob/user)
	tgui_interact(user)

/obj/machinery/photocopier/faxmachine/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "Fax", name)
		ui.open()

/obj/machinery/photocopier/faxmachine/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	data["name"] = department
	data["pdas"] = LAZYLEN(linked_pdas)
	data["authenticated"] = !!authenticated
	data["scan"] = scan ? "[scan.registered_name ? scan.registered_name : "Unknown"] ([scan.assignment ? scan.assignment : "Unknown"])" : null
	data["network"] = "[GLOB.using_map.boss_name] Network"
	data["paper"] = copyitem ? copyitem.name : null
	data["destination"] = destination ? destination : "Nobody"
	data["destinations"] = GLOB.alldepartments + GLOB.admin_departments
	data["send_cooldown"] = get_fax_cooldown()
	return data

/obj/machinery/photocopier/faxmachine/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("send")
			if(!authenticated || !copyitem)
				return FALSE
			if(destination in GLOB.admin_departments)
				send_admin_fax(usr, destination)
			else
				sendfax(destination, usr)
			return TRUE
		if("remove")
			OnRemove(usr)
			return TRUE
		if("scan_card")
			if(scan)
				if(ishuman(usr))
					usr.put_in_hands(scan)
				else
					scan.dropInto(loc)
				scan = null
				playsound(src, 'mods/newUI/sound/card_insert.ogg', 40)
			else
				var/obj/item/I = usr.get_active_hand()
				if(istype(I, /obj/item/card/id) && usr.unEquip(I, src))
					scan = I
					playsound(src, 'mods/newUI/sound/card_insert.ogg', 40)
			authenticated = 0
			return TRUE
		if("dept")
			var/desired_destination = params["destination"]
			if(desired_destination in (GLOB.alldepartments + GLOB.admin_departments))
				destination = desired_destination
				return TRUE
			return FALSE
		if("auth")
			if(!authenticated && scan)
				if(has_access(send_access, scan.GetAccess()))
					authenticated = 1
			return TRUE
		if("logout")
			authenticated = 0
			return TRUE
