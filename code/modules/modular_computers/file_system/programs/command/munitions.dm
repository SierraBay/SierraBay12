/datum/computer_file/program/munitions
	filename = "munitionscontrol"
	filedesc = "Munitions Control Program"
	nanomodule_path = /datum/nano_module/program/munitions
	program_icon_state = "munitions"
	program_key_state = "security_key"
	program_menu_icon = "bullet"
	extended_desc = "Program for controlling munitions loading and arming systems."
	requires_ntnet = FALSE
	size = 8
	category = PROG_COMMAND
	usage_flags = PROGRAM_CONSOLE
	requires_ntnet_feature = NTNET_SYSTEMCONTROL
	required_access = access_bridge

/datum/computer_file/program/munitions/syndicate
	nanomodule_path = /datum/nano_module/program/munitions/syndicate
	required_access = access_syndicate
	available_on_ntnet = FALSE

/datum/nano_module/program/munitions
	name = "Munitions Control Program"
	var/access_req = list(access_bridge)
	var/list/monitored_munitions = list()
	var/obj/overmap/visitable/linked = null

/datum/nano_module/program/munitions/syndicate
	access_req = list(access_syndicate)

/datum/nano_module/program/munitions/New()
	..()
	linked = get_owning_sector_recursive(nano_host())
	if (linked)
		GLOB.payload_interface_updated.register(linked, src, PROC_REF(update_panel))

/datum/nano_module/program/munitions/Destroy()
	if (linked)
		GLOB.payload_interface_updated.unregister(linked, src, PROC_REF(update_panel))
	. = ..()

/datum/nano_module/program/munitions/proc/update_panel()
	SStgui.update_uis(src)

/datum/nano_module/program/munitions/proc/collect_munitions()
	var/list/output = list()
	for (var/obj/machinery/payload_interface/interface in SSmachines.machinery)
		if (linked?.check_ownership(interface))
			output += interface
	return output

/datum/nano_module/program/munitions/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/computer_file/program/munitions/proc/configure(mob/user, obj/structure/missile/missile)
	var/list/obj/item/missile_equipment/options = list()
	for (var/slot in missile.equipment)
		var/obj/item/missile_equipment/part = missile.equipment[slot]
		if (part && part.can_configure())
			options += part
	if (!LAZYLEN(options))
		to_chat(user, SPAN_WARNING("\The [missile] does not have any configurable parts!"))
		return
	var/obj/item/missile_equipment/part_to_configure = input("Select a part to configure") as null|obj in options
	if (part_to_configure && istype(part_to_configure))
		part_to_configure.configure(user)

/datum/computer_file/program/munitions/Topic(href, href_list)
	if (..())
		return TOPIC_HANDLED

	var/mob/user = usr
	var/datum/nano_module/program/munitions/module = NM

	if (!module?.check_access(user, module.access_req))
		return TOPIC_NOACTION

	var/obj/machinery/payload_interface/interface = locate(href_list["target"])
	if (!istype(interface) || !module.linked?.check_ownership(interface))
		return TOPIC_NOACTION

	switch(href_list["action"])
		if ("load")
			if (interface)
				interface.load()
		if ("arm")
			if (interface && interface.can_arm())
				interface.arm(user)
		if ("fire")
			if (interface && interface.can_arm())
				interface.fire(user)
		if ("configure")
			if (interface && !interface.arming)
				var/obj/structure/missile/missile = interface.get_payload()
				if (istype(missile))
					configure(user, missile)
	SSnano.update_uis(NM)
	return TOPIC_HANDLED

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
