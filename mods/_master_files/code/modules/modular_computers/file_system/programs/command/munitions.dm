/datum/nano_module/program/munitions/update_panel()
	SStgui.update_uis(src)

/datum/nano_module/program/munitions/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/munitions/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosMunitions", name)
		ui.open()

/datum/nano_module/program/munitions/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	data["authenticated"] = !!check_access(user, access_req)

	var/list/armers = list()
	var/list/loaders = list()
	for(var/obj/machinery/payload_interface/interface as anything in collect_munitions())
		if(!istype(interface))
			continue
		var/obj/structure/missile/payload = interface.get_payload()
		if(interface.allow_arming)
			armers += list(list(
				"ref" = "\ref[interface]",
				"display_name" = interface.name,
				"has_payload" = !isnull(payload),
				"payload_data" = payload ? payload.name : null,
				"loading" = !!interface.loading,
				"arming" = !!payload?.armed,
				"firing" = !!interface.firing,
			))
		else
			loaders += list(list(
				"ref" = "\ref[interface]",
				"display_name" = interface.name,
				"has_payload" = !isnull(payload),
				"payload_data" = payload ? payload.name : null,
				"loading" = !!interface.loading,
			))

	data["armers"] = armers
	data["loaders"] = loaders
	return data

/datum/nano_module/program/munitions/proc/configure_missile(mob/user, obj/structure/missile/missile, datum/tgui/ui, datum/tgui_state/state)
	if(!istype(missile))
		return
	var/list/obj/item/missile_equipment/options = list()
	for(var/slot in missile.equipment)
		var/obj/item/missile_equipment/part = missile.equipment[slot]
		if(part && part.can_configure())
			options += part
	if(!LAZYLEN(options))
		to_chat(user, SPAN_WARNING("\The [missile] does not have any configurable parts!"))
		return
	var/obj/item/missile_equipment/part_to_configure = tgui_input_list(user, "Select a part to configure", "Configure Munitions", options)
	if(!istype(part_to_configure) || QDELETED(part_to_configure) || QDELETED(missile) || QDELETED(src))
		return
	if(ui && state && tgui_status(user, state) != STATUS_INTERACTIVE)
		return
	part_to_configure.configure(user)

/datum/nano_module/program/munitions/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/mob/user = ui?.user
	if(!user || !check_access(user, access_req))
		return FALSE

	if(!istext(params["target"]))
		return FALSE
	var/obj/machinery/payload_interface/interface = locate(params["target"]) in SSmachines.machinery
	if(!istype(interface) || !linked?.check_ownership(interface))
		return FALSE

	switch(action)
		if("load")
			interface.load()
			return TRUE
		if("arm")
			if(!interface.can_arm())
				return FALSE
			interface.arm(user)
			return TRUE
		if("fire")
			if(!interface.can_arm())
				return FALSE
			interface.fire()
			return TRUE
		if("configure")
			if(interface.arming || interface.firing)
				return FALSE
			var/obj/structure/missile/missile = interface.get_payload()
			if(!istype(missile) || missile.armed)
				return FALSE
			configure_missile(user, missile, ui, state)
			return TRUE

	return FALSE
