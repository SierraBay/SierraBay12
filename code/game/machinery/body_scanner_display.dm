/obj/machinery/body_scan_display
	name = "body scan display"
	desc = "A wall-mounted display linked to a body scanner."
	icon = 'icons/obj/machines/modular_telescreen.dmi'
	icon_state = "operating"
	var/icon_state_unpowered = "telescreen"
	anchored = TRUE
	density = FALSE
	idle_power_usage = 75
	active_power_usage = 300
	construct_state = /singleton/machine_construction/default/panel_closed
	uncreated_component_parts = null
	stat_immune = 0
	w_class = ITEM_SIZE_HUGE

	machine_name = "body scanner display"
	machine_desc = "Receives body scans from a linked body scanner and allows them to be viewed remotely."

	var/list/bodyscans = list()
	var/selected = 0
	var/active_tab = "vitals" 	//[SIERRA-ADD]

/obj/machinery/body_scan_display/proc/add_new_scan(list/scan)
	bodyscans += list(scan.Copy())
	SStgui.update_uis(src)

/obj/machinery/body_scan_display/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/body_scan_display/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "BodyScanner", "Body Scan Display")
		ui.open()

/obj/machinery/body_scan_display/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/report = body_scan_report(selected ? bodyscans[selected] : null, user, active_tab)
	var/list/scans = list()
	for(var/list/scan in bodyscans)
		scans += list(list("name" = scan["name"], "time" = scan["time"], "id" = "\ref[scan]"))
	report["scans"] = scans
	report["selected"] = selected
	return report

/obj/machinery/body_scan_display/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(inoperable())
		return FALSE
	if(action == "set_tab" && (params["tab"] in list("vitals", "organs", "reagents", "trauma")))
		active_tab = params["tab"]
		return TRUE
	var/selection = params["index"]
	if(!isnum(selection) || selection != round(selection) || !is_valid_index(selection, bodyscans) || params["id"] != "\ref[bodyscans[selection]]")
		return FALSE
	if(action == "view")
		selected = selection
		return TRUE
	if(action == "delete")
		if(selected == selection)
			selected = 0
		else if(selected > selection)
			selected--
		bodyscans.Cut(selection, selection + 1)
		return TRUE
	return FALSE
