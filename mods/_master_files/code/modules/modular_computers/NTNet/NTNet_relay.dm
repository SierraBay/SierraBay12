/obj/machinery/ntnet_relay/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/obj/machinery/ntnet_relay/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/ntnet_relay/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtnetRelay", "NTNet Quantum Relay")
		ui.open()

/obj/machinery/ntnet_relay/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return list(
		"relay_id" = relay_id,
		"enabled" = !!enabled,
		"dos_capacity" = dos_capacity,
		"dos_overload" = dos_overload,
		"dos_crashed" = !!dos_failure,
		"portable_drive" = !!get_component_of_type(/obj/item/stock_parts/computer/hard_drive/portable),
		"banned_count" = ntnet_global ? length(ntnet_global.banned_nids) : 0,
	)

/obj/machinery/ntnet_relay/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	switch(action)
		if("restart")
			dos_overload = 0
			dos_failure = FALSE
			update_icon()
			ntnet_global?.add_log("Quantum relay ([relay_id]) manually restarted from overload recovery mode to normal operation mode.")
		if("toggle")
			enabled = !enabled
			ntnet_global?.add_log("Quantum relay ([relay_id]) manually [enabled ? "enabled" : "disabled"].")
			update_icon()
		if("purge")
			if(!ntnet_global)
				return FALSE
			ntnet_global.banned_nids.Cut()
			ntnet_global.add_log("Override: Network blacklist manually cleared from Quantum relay ([relay_id]).")
		if("eject_drive")
			if(!uninstall_component(/obj/item/stock_parts/computer/hard_drive/portable))
				return FALSE
			visible_message("[icon2html(src, viewers(get_turf(src)))] [src] beeps and ejects its portable disk.")
		else
			return FALSE
	add_fingerprint(ui.user)
	return TRUE
