/datum/computer_file/program/docking
	filename = "docking"
	filedesc = "Docking Control"
	required_access = access_bridge
	nanomodule_path = /datum/nano_module/program/docking
	program_icon_state = "supply"
	program_key_state = "rd_key"
	program_menu_icon = "triangle-2-e-w"
	extended_desc = "A management tool that lets you see the status of the docking ports."
	size = 10
	usage_flags = PROGRAM_CONSOLE | PROGRAM_LAPTOP
	available_on_ntnet = TRUE
	requires_ntnet = TRUE
	category = PROG_SUPPLY

/datum/computer_file/program/docking/on_startup()
	. = ..()
	if(NM)
		var/datum/nano_module/program/docking/NMD = NM
		NMD.refresh_docks()

/datum/nano_module/program/docking
	name = "Docking Control program"
	available_to_ai = TRUE
	var/list/docking_controllers = list() //list of tags

/datum/nano_module/program/docking/New(datum/host, topic_manager)
	..()
	refresh_docks()

/datum/nano_module/program/docking/proc/refresh_docks()
	docking_controllers.Cut()
	var/list/zlevels = GetConnectedZlevels(get_host_z())
	for(var/obj/machinery/embedded_controller/radio/airlock/docking_port/D as anything in SSmachines.get_machinery_of_type(/obj/machinery/embedded_controller/radio/airlock/docking_port))
		if(D.z in zlevels)
			var/shuttleside = 0
			for(var/sname in SSshuttle.shuttles) //do not touch shuttle-side ones
				var/datum/shuttle/autodock/S = SSshuttle.shuttles[sname]
				if(istype(S) && S.shuttle_docking_controller)
					if(S.shuttle_docking_controller.id_tag == D.program.id_tag)
						shuttleside = 1
						break
			if(shuttleside)
				continue
			docking_controllers += D.program.id_tag

/datum/nano_module/program/docking/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/docking/Topic(href, href_list, state)
	if(..())
		return 1
	if(istext(href_list["edit_code"]))
		var/datum/computer/file/embedded_program/docking/P = SSshuttle.docking_registry[href_list["edit_code"]]
		if(P)
			var/newcode = input("Input new docking codes", "Docking codes", P.docking_codes) as text|null
			if(!CanInteract(usr,state))
				return
			if (newcode)
				P.docking_codes = uppertext(newcode)
		return 1
	if(istext(href_list["dock"]))
		var/datum/computer/file/embedded_program/docking/P = SSshuttle.docking_registry[href_list["dock"]]
		if(P)
			P.receive_user_command("dock")
		return 1
	if(istext(href_list["undock"]))
		var/datum/computer/file/embedded_program/docking/P = SSshuttle.docking_registry[href_list["undock"]]
		if(P)
			P.receive_user_command("undock")
		return 1

/datum/nano_module/program/docking/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosDockingControl", name)
		ui.open()

/datum/nano_module/program/docking/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/list/docks = list()
	for(var/docktag in docking_controllers)
		var/datum/computer/file/embedded_program/docking/P = SSshuttle.docking_registry[docktag]
		if(!istype(P))
			continue
		var/status_key = P.get_docking_status()
		var/docking_attempt = !!(P.tag_target && !P.dock_state)
		var/docked = !!(P.tag_target && (P.dock_state == STATE_DOCKED))
		docks += list(list(
			"tag" = P.id_tag,
			"location" = html_decode(P.get_name()),
			"status" = capitalize(status_key),
			"status_key" = status_key,
			"docking_attempt" = docking_attempt,
			"docked" = docked,
			"codes" = P.docking_codes ? P.docking_codes : null,
		))
	data["docks"] = docks
	return data

/datum/nano_module/program/docking/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	if(action == "refresh")
		refresh_docks()
		return TRUE

	var/tag = params["tag"]
	if(!istext(tag) || !length(tag) || !(tag in docking_controllers))
		return FALSE

	var/datum/computer/file/embedded_program/docking/P = SSshuttle.docking_registry[tag]
	if(!istype(P))
		return FALSE

	var/mob/user = ui.user
	switch(action)
		if("edit_code")
			if(params["clear"])
				P.docking_codes = null
				return TRUE
			var/newcode
			if(istext(params["code"]))
				newcode = trim_left(trim_right(sanitizeSafe(params["code"], MAX_NAME_LEN, encode = 0)))
			else
				newcode = tgui_input_text(user, "Input new docking codes", "Docking codes", P.docking_codes, MAX_NAME_LEN)
				if(QDELETED(src) || QDELETED(ui) || tgui_status(user, state) != STATUS_INTERACTIVE || !(tag in docking_controllers))
					return FALSE
				if(isnull(newcode))
					return FALSE
				newcode = trim_left(trim_right(newcode))
			if(!length(newcode))
				return FALSE
			P.docking_codes = uppertext(newcode)
			return TRUE

		if("dock")
			. = !!P.receive_user_command("dock")
			P.master?.update_processing() // [SIERRA-ADD]
			return

		if("undock")
			. = !!P.receive_user_command("undock")
			P.master?.update_processing() // [SIERRA-ADD]
			return

	return FALSE
