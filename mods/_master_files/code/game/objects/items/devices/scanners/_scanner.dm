/obj/item/device/scanner/show_menu(mob/user)
	tgui_interact(user)

/obj/item/device/scanner/tgui_state(mob/user)
	return GLOB.tgui_hands_state

/obj/item/device/scanner/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "HandheldScanner", scan_title || capitalize(name))
		ui.open()

/obj/item/device/scanner/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return list(
		"scanner_name" = capitalize(name),
		"scan_title" = scan_title,
		"scan_data" = scan_data,
		"has_scan" = !!scan_data,
	)

/obj/item/device/scanner/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/mob/user = ui.user
	switch(action)
		if("print")
			print_report(user)
			return TRUE
		if("clear")
			to_chat(user, "You clear data buffer on [src].")
			scan_data = null
			scan_title = null
			return TRUE
