/obj/machinery/computer/fusion
	var/tgui_interface

/obj/machinery/computer/fusion/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	if(tgui_interface)
		tgui_interact(user)
		return
	return ..()

/obj/machinery/computer/fusion/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/computer/fusion/tgui_interact(mob/user, datum/tgui/ui)
	if(!tgui_interface)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, tgui_interface, capitalize(name))
		ui.open()

/obj/machinery/computer/fusion/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/local_network/lan = get_local_network()
	return list(
		"id" = lan ? lan.id_tag : "unset",
		"name" = capitalize(name),
	)
