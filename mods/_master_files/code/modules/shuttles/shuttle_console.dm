/obj/machinery/computer/shuttle_control/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/computer/shuttle_control/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/obj/machinery/computer/shuttle_control/tgui_interact(mob/user, datum/tgui/ui)
	var/datum/shuttle/autodock/shuttle = SSshuttle.shuttles[shuttle_tag]
	if(!istype(shuttle))
		to_chat(user, SPAN_WARNING("Unable to establish link with the shuttle."))
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "ShuttleConsole", "[shuttle_tag] Shuttle Control")
		ui.open()

/obj/machinery/computer/shuttle_control/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/shuttle/autodock/shuttle = SSshuttle.shuttles[shuttle_tag]
	if(!istype(shuttle))
		return list("connected" = FALSE)

	var/list/data = get_ui_data(shuttle)
	data["connected"] = TRUE
	data["shuttle_tag"] = shuttle_tag
	data["is_multi"] = istype(src, /obj/machinery/computer/shuttle_control/multi)
	data["is_explore"] = istype(src, /obj/machinery/computer/shuttle_control/explore)
	return data

/obj/machinery/computer/shuttle_control/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/datum/shuttle/autodock/shuttle = SSshuttle.shuttles[shuttle_tag]
	if(!istype(shuttle))
		return FALSE

	if(!(action in list("move", "force", "cancel", "set_codes", "pick", "advancedpick")))
		return FALSE

	var/list/href_list = list("[action]" = 1)
	if(islist(params))
		href_list += params
	handle_topic_href(shuttle, href_list, ui.user)
	add_fingerprint(ui.user)
	return TRUE
