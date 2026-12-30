/obj/machinery/body_scanconsole
	var/obj/machinery/bodyscanner/connected
	var/stored_scan_subject
	name = "body scanner console"
	desc = "A small terminal used to operate an adjacent body scanner, view the results of a scan, and send those results to connected medical displays."
	icon = 'icons/obj/machines/medical/bodyscanner.dmi'
	icon_state = "body_scanner_console"
	density = FALSE
	anchored = TRUE
	construct_state = /singleton/machine_construction/default/panel_closed
	uncreated_component_parts = null
	stat_immune = 0

	machine_name = "body scanner console"
	machine_desc = "A small touchscreen terminal, used to operate an adjacent body scanner, as well as viewing and manipulating its readouts."

	var/list/connected_displays = list()
	var/list/scan_data
	var/active_tab = "vitals"	//[SIERRA-ADD]
	var/obj/item/stock_parts/computer/hard_drive/portable/disk = null	//Stores the data disk. [SIERRA-ADD]

/obj/machinery/body_scanconsole/Initialize(mapload, d = 0, populate_parts = TRUE) // [SIERRA-EDIT] - Was: Initialize()
	. = ..()
	FindScanner()
	update_icon()
	// [SIERRA-ADD] - No free disk in frame-built consoles
	if(populate_parts)
		disk = new /obj/item/stock_parts/computer/hard_drive/portable/advanced(src)
	// [/SIERRA-ADD]

/obj/machinery/body_scanconsole/on_update_icon()
	ClearOverlays()
	if(panel_open)
		AddOverlays("[icon_state]_panel")
	if(!connected?.inoperable())
		AddOverlays(emissive_appearance(icon, "[icon_state]_lights"))
		AddOverlays("[icon_state]_lights")

/obj/machinery/body_scanconsole/ex_act(severity)

	switch(severity)
		if(EX_ACT_DEVASTATING)
			qdel(src)
		if(EX_ACT_HEAVY)
			if (prob(50))
				qdel(src)

/obj/machinery/body_scanconsole/proc/FindScanner()
	for(var/D in GLOB.cardinal)
		connected = locate(/obj/machinery/bodyscanner, get_step(src, D))
		if(connected)
			break
		GLOB.destroyed_event.register(connected, src, PROC_REF(unlink_scanner))
	update_icon()

/obj/machinery/body_scanconsole/proc/unlink_scanner(obj/machinery/bodyscanner/scanner)
	GLOB.destroyed_event.unregister(scanner, src, PROC_REF(unlink_scanner))
	connected = null
	update_icon()

/obj/machinery/body_scanconsole/proc/FindDisplays()
	for(var/obj/machinery/body_scan_display/D as anything in SSmachines.get_machinery_of_type(/obj/machinery/body_scan_display))
		if (AreConnectedZLevels(D.z, z))
			connected_displays += D
			GLOB.destroyed_event.register(D, src, PROC_REF(remove_display))
	return !!length(connected_displays)

/obj/machinery/body_scanconsole/attack_hand(mob/user)
	if(!connected || connected.inoperable())
		to_chat(user, SPAN_WARNING("This console is not connected to a functioning body scanner."))
		return TRUE
	return ..()

/obj/machinery/body_scanconsole/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/proc/body_scan_report(list/scan, mob/user, tab)
	var/list/report = list("active_tab" = tab, "header" = null, "details" = null)
	if(scan)
		var/skill = user.get_skill_value(SKILL_MEDICAL)
		report["header"] = display_medical_data_header(scan, skill)
		report["details"] = tab == "organs" ? display_medical_data_body(scan, skill) : display_medical_data_health(scan, skill)
	return report

/obj/machinery/body_scanconsole/tgui_status(mob/user, datum/tgui_state/state)
	if(!connected || connected.inoperable() || inoperable())
		return STATUS_CLOSE
	return ..()

/obj/machinery/body_scanconsole/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "BodyScanner", "Body Scanner")
		ui.open()

/obj/machinery/body_scanconsole/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/report = body_scan_report(scan_data, user, active_tab)
	report["has_disk"] = !!disk
	report["scanEnabled"] = !!connected?.occupant
	report["isCompatible"] = ishuman(connected?.occupant)
	return report

/obj/machinery/body_scanconsole/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/mob/user = ui.user
	if(action == "set_tab" && (params["tab"] in list("vitals", "organs", "reagents", "trauma")))
		active_tab = params["tab"]
		return TRUE
	if(action == "scan")
		if (!connected.occupant)
			to_chat(user, SPAN_WARNING("[icon2html(src, user)]The body scanner is empty."))
			return TRUE
		if (!istype(connected.occupant))
			to_chat(user, SPAN_WARNING("[icon2html(src, user)]The body scanner cannot scan that lifeform."))
			return TRUE
		scan_data = connected.occupant.get_raw_medical_data(TRUE, connected.scan_for_present_mutations)

		stored_scan_subject = connected.occupant
		user.visible_message(
			SPAN_NOTICE("\The [user] performs a scan of \the [connected.occupant] using \the [initial(connected.name)]."),
			SPAN_NOTICE("You run a full-body diagnostic of \the [connected.occupant] using \the [initial(connected.name)]."),
			SPAN_ITALIC("You hear a series of beeps, followed by a deep humming sound.")
		)
		playsound(connected.loc, 'sound/machines/medbayscanner.ogg', 50)
		savescan() // SIERRA-ADD
		return TRUE

	if(action == "print")
		if (!scan_data)
			to_chat(user, SPAN_WARNING("[icon2html(src, user)]Error: No scan stored."))
			return TRUE
		var/list/scan = scan_data
		new /obj/item/paper/bodyscan(loc, "Printout error.", "Body scan report - [stored_scan_subject]", scan.Copy())
		return TRUE

	if(action == "push" && scan_data)
		if(!length(connected_displays) && !FindDisplays())
			to_chat(user, SPAN_WARNING("[icon2html(src, user)]Error: No configured displays detected."))
			return TRUE
		for(var/obj/machinery/body_scan_display/D in connected_displays)
			D.add_new_scan(scan_data)
		user.visible_message(
			SPAN_NOTICE("\The [user] keys a command into \the [src]."),
			SPAN_NOTICE("The console beeps, confirming it has successfully sent the scan to the connected displays."),
			SPAN_ITALIC("You hear someone typing on a terminal, then a beep.")
		)
		return TRUE

	if(action == "erase")
		scan_data = null
		stored_scan_subject = null
		return TRUE

// SIERRA-ADD
	if(action == "eject")
		if(disk)
			disk.forceMove(get_turf(src))
			disk = null
// /SIERRA-ADD
		return TRUE

/obj/machinery/body_scanconsole/state_transition(singleton/machine_construction/default/new_state)
	. = ..()
	if(istype(new_state))
		updateUsrDialog()

/obj/machinery/body_scanconsole/proc/remove_display(obj/machinery/body_scan_display/display)
	connected_displays -= display
	GLOB.destroyed_event.unregister(display, src, PROC_REF(remove_display))

/obj/machinery/body_scanconsole/Destroy()
	. = ..()
	for(var/D in connected_displays)
		remove_display(D)
	unlink_scanner(connected)

// SIERRA-ADD
/obj/machinery/body_scanconsole/use_tool(obj/item/D, mob/living/user, list/click_params)
	. = ..()
	if(istype(D, /obj/item/stock_parts/computer/hard_drive/portable))
		if(disk)
			to_chat(user, SPAN_NOTICE("A disk is already loaded into the machine."))
			return

		user.drop_item()
		D.forceMove(src)
		disk = D
		to_chat(user, SPAN_NOTICE("You add \the [D] to the machine."))
		SStgui.update_uis(src)

/obj/machinery/body_scanconsole/proc/savescan()
	if(!disk)
		return
	var/datum/computer_file/data/bodyscan/file = new /datum/computer_file/data/bodyscan
	var/list/filedata = scan_data
	var/name = file.set_filename("[connected.occupant]-[stationtime2text()]")
	disk.save_data_file(name, filedata.Copy(), file_type = /datum/computer_file/data/bodyscan)
// /SIERRA-ADD
