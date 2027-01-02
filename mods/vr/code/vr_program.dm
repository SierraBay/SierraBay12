#define VRCONTROL_HOME 1

/obj/machinery/computer/modular/preset/vr_control
	default_software = list(
		/datum/computer_file/program/vr_control
	)
	autorun_program = /datum/computer_file/program/vr_control

/datum/computer_file/program/vr_control
	filename = "vrcontrol"
	filedesc = "VR Control"
	program_icon_state = "generic"
	program_menu_icon = "image"
	extended_desc = "Maintains the active digital space used by VR pods and VR implants. Can be used to monitor occupants, change the area, or send a message to everyone inside VR."
	size = 32
	available_on_ntnet = FALSE
	usage_flags = PROGRAM_CONSOLE | PROGRAM_LAPTOP | PROGRAM_TELESCREEN
	nanomodule_path = /datum/nano_module/program/vr_control
	program_key_state = "generic_key" //New

/datum/computer_file/program/vr_control/process_tick()
	..()
	var/datum/nano_module/program/vr_control/VRC = NM
	if(istype(VRC))
// [SIERRA-EDIT] - Push TGUI updates and refresh static templates when emag state changes
		var/new_emagged = !!computer?.emagged()
		if(VRC.emagged != new_emagged)
			VRC.emagged = new_emagged
			VRC.update_tgui_static_data_for_all_viewers()
		SStgui.update_uis(VRC)
// [/SIERRA-EDIT]

/datum/nano_module/program/vr_control
	name = "VR Control"
	var/prog_state = VRCONTROL_HOME
	var/emagged = FALSE
	var/area_cooldown = 0
	var/list/simulated_objects = list()
	var/selected_zone

// [SIERRA-EDIT] - Replace NanoUI backend with TGUI backend
/datum/nano_module/program/vr_control/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, state = null)
	tgui_interact(user)

/datum/nano_module/program/vr_control/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "VrControl", name)
		ui.open()

/datum/nano_module/program/vr_control/tgui_static_data(mob/user)
	var/list/templates = list()
	for(var/template_name in GLOB.vr_areas)
		templates += list(list("name" = template_name))

	var/list/emag_templates = null
	if(emagged)
		emag_templates = list()
		for(var/template_name in GLOB.emagged_vr_areas)
			emag_templates += list(list("name" = template_name))

	return list(
		"templates" = templates,
		"emag_templates" = emag_templates,
	)

/datum/nano_module/program/vr_control/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	data["on_cooldown"] = (area_cooldown > world.time)
	data["cooldown_remaining"] = max(0, round((area_cooldown - world.time) / 10))
	data["selected_zone"] = selected_zone

	var/list/occupants = list()
	for(var/mob/living/L as anything in SSvirtual_reality.virtual_occupants_to_mobs)
		var/mob/living/virtual = SSvirtual_reality.get_surrogate_for(L)
		if(!istype(virtual))
			continue
		var/role = virtual.mind?.assigned_role || "Unknown"
		occupants += list(list(
			"name" = "[L.real_name] - [role]",
			"mob_ref" = "\ref[virtual]",
		))
	data["occupants"] = occupants

	var/list/active_templates = list()
	for(var/zone in GLOB.active_vr_areas)
		if(zone in SSvirtual_reality.special_zones)
			continue
		var/area/active_area = GLOB.active_vr_areas[zone]
		if(!istype(active_area))
			continue
		active_templates += list(list(
			"name" = zone,
			"zone" = zone,
			"template" = active_area.name,
			"selected" = (selected_zone == zone),
		))
	data["active_templates"] = active_templates
	return data

/datum/nano_module/program/vr_control/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/mob/user = ui.user
	if(!user)
		return FALSE

	switch(action)
		if("msg_all_occupants")
			var/our_msg = tgui_input_text(user, "Enter a message to send to all connected users.", "Message All", max_length = MAX_MESSAGE_LEN, encode = FALSE)
			our_msg = our_msg ? sanitize(our_msg) : null
			if(!our_msg || QDELETED(src) || tgui_status(user, state) != STATUS_INTERACTIVE)
				return FALSE
			for(var/mob/living/L as anything in SSvirtual_reality.virtual_mobs_to_occupants)
				to_chat(L, SPAN_NOTICE(FONT_LARGE("<b><i>You hear a voice coming through speakers all around:</i></b> \"[our_msg]\"")))
			to_chat(user, SPAN_NOTICE("Message sent to all VR users: \"[our_msg]\""))
			return TRUE

		if("msg_occupant")
			var/mob_ref = params["mob_ref"]
			if(!istext(mob_ref))
				return FALSE
			var/mob/living/L = locate(mob_ref) in SSvirtual_reality.virtual_mobs_to_occupants
			if(!istype(L))
				to_chat(user, SPAN_WARNING("The system could not find the specified user."))
				return FALSE
			var/our_msg = tgui_input_text(user, "Enter a message to send to [L].", "Message User", max_length = MAX_MESSAGE_LEN, encode = FALSE)
			our_msg = our_msg ? sanitize(our_msg) : null
			if(!our_msg || QDELETED(src) || QDELETED(L) || tgui_status(user, state) != STATUS_INTERACTIVE)
				return FALSE
			to_chat(L, SPAN_NOTICE(FONT_LARGE("<b><i>A holographic message appears in front of you:</i></b> \"[our_msg]\"")))
			to_chat(user, SPAN_NOTICE("Message sent to [L]: \"[our_msg]\""))
			return TRUE

		if("select_zone")
			var/zone = params["zone"]
			if(!istext(zone) || !GLOB.active_vr_areas[zone] || (zone in SSvirtual_reality.special_zones))
				selected_zone = null
				to_chat(user, SPAN_WARNING("The system could not find the specified VR zone."))
				return TRUE
			selected_zone = zone
			to_chat(user, SPAN_NOTICE("Selected VR zone: [selected_zone]"))
			return TRUE

		if("load_template")
			var/template_name = params["template"]
			if(!istext(template_name))
				return FALSE
			var/is_standard = (template_name in GLOB.vr_areas)
			var/is_emagged_tpl = emagged && (template_name in GLOB.emagged_vr_areas)
			if(!is_standard && !is_emagged_tpl)
				to_chat(user, SPAN_WARNING("The system could not find the specified template."))
				return FALSE
			if(!selected_zone || !GLOB.active_vr_areas[selected_zone] || (selected_zone in SSvirtual_reality.special_zones))
				to_chat(user, SPAN_WARNING("No VR zone selected. Cannot load template."))
				return FALSE
			if(area_cooldown > world.time)
				to_chat(user, SPAN_WARNING("VR program is recalibrating, try again later."))
				return FALSE
			addtimer(new Callback(SSvirtual_reality, TYPE_PROC_REF(/datum/controller/subsystem/virtual_reality, load_template), src, user, selected_zone, template_name), 0)
			return TRUE

	return FALSE
// [/SIERRA-EDIT]

/datum/extension/interactive/ntos/get_ntnet_status()
	if(on)
		var/z_level = get_z(holder)

		if (z_level in GLOB.using_map.vr_levels)
			return 3
	. = ..()

#undef VRCONTROL_HOME
