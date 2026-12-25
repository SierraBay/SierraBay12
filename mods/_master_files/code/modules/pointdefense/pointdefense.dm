/obj/machinery/pointdefense_control/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/pointdefense_control/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/pointdefense_control/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "PointDefenseControl", capitalize(name))
		ui.open()

/obj/machinery/pointdefense_control/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/extension/local_network_member/pointdefense = get_extension(src, /datum/extension/local_network_member)
	var/datum/local_network/lan = pointdefense?.get_local_network()
	var/list/turrets = list()
	if(lan)
		var/list/pointdefense_turrets = lan.get_devices(/obj/machinery/pointdefense)
		for(var/i in 1 to LAZYLEN(pointdefense_turrets))
			var/obj/machinery/pointdefense/PD = pointdefense_turrets[i]
			if(!istype(PD) || QDELETED(PD))
				continue
			turrets += list(list(
				"id" = "#[i]",
				"ref" = "\ref[PD]",
				"active" = !!PD.active,
				"effective_range" = PD.kill_range,
				"reaction_wheel_delay" = round(PD.rotation_speed / (1 SECONDS), 0.01),
				"recharge_time" = round(PD.charge_cooldown / (1 SECONDS), 0.01),
			))
	return list(
		"id" = lan ? lan.id_tag : "unset",
		"name" = capitalize(name),
		"turrets" = turrets,
	)

/obj/machinery/pointdefense_control/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(action != "toggle_active")
		return FALSE
	var/raw_ref = params["ref"]
	if(!istext(raw_ref) || !length(raw_ref))
		return FALSE
	var/obj/machinery/pointdefense/PD = locate(raw_ref)
	if(!istype(PD) || QDELETED(PD))
		return FALSE
	var/datum/extension/local_network_member/pointdefense = get_extension(src, /datum/extension/local_network_member)
	var/datum/local_network/lan = pointdefense?.get_local_network()
	if(!lan || !lan.is_connected(PD))
		return FALSE
	if(!PD.Activate())
		PD.Deactivate()
	add_fingerprint(ui.user)
	return TRUE
