/datum/computer_file/program/scanner
	filename = "scndvr"
	filedesc = "Scanner"
	extended_desc = "This program allows setting up and using an attached scanner module."
	program_icon_state = "generic"
	program_key_state = "generic_key"
	size = 6
	requires_ntnet = FALSE
	available_on_ntnet = TRUE
	usage_flags = PROGRAM_ALL
	nanomodule_path = /datum/nano_module/program/scanner
	category = PROG_UTIL

	/// Whether or not the program is synched with the scanner module.
	var/using_scanner = FALSE
	/// Buffers scan output for saving/viewing.
	var/data_buffer = ""
	/// The type of file the data will be saved to.
	var/scan_file_type = /datum/computer_file/data/text
	var/list/metadata_buffer = list()
	var/paper_type

/datum/computer_file/program/scanner/proc/connect_scanner()
	if(!computer)
		return FALSE
	var/obj/item/stock_parts/computer/scanner/scanner = computer.get_component(PART_SCANNER)
	if(scanner && istype(src, scanner.driver_type))
		using_scanner = TRUE
		scanner.driver = src
		return TRUE
	return FALSE

/datum/computer_file/program/scanner/proc/disconnect_scanner()
	using_scanner = FALSE
	if(computer)
		var/obj/item/stock_parts/computer/scanner/scanner = computer.get_component(PART_SCANNER)
		if(scanner && (src == scanner.driver))
			scanner.driver = null
	data_buffer = null
	metadata_buffer.Cut()
	return TRUE

/datum/computer_file/program/scanner/proc/save_scan(name)
	if(!data_buffer)
		return FALSE
	if(!computer.create_data_file(name, data_buffer, scan_file_type, metadata_buffer.Copy()))
		return FALSE
	return TRUE

/datum/computer_file/program/scanner/proc/check_scanning()
	if(!computer)
		return FALSE
	var/obj/item/stock_parts/computer/scanner/scanner = computer.get_component(PART_SCANNER)
	if(!scanner)
		return FALSE
	if(!scanner.can_run_scan)
		return FALSE
	if(!scanner.check_functionality())
		return FALSE
	if(!using_scanner)
		return FALSE
	if(src != scanner.driver)
		return FALSE
	return TRUE

/datum/computer_file/program/scanner/Topic(href, href_list)
	if(..())
		return TOPIC_HANDLED

	if(href_list["connect_scanner"])
		if(text2num(href_list["connect_scanner"]))
			if(!connect_scanner())
				to_chat(usr, "Scanner installation failed.")
		else
			disconnect_scanner()
		return TOPIC_HANDLED

	if(href_list["scan"])
		if(check_scanning())
			metadata_buffer.Cut()
			var/obj/item/stock_parts/computer/scanner/scanner = computer.get_component(PART_SCANNER)
			scanner.run_scan(usr, src)
		return TOPIC_HANDLED

	if(href_list["save"])
		var/name = sanitize(input(usr, "Enter file name:", "Save As") as text|null)
		if(!save_scan(name))
			to_chat(usr, "Scan save failed.")
		return TOPIC_HANDLED

	if(.)
		SSnano.update_uis(NM)

/datum/nano_module/program/scanner
	name = "Scanner"

/datum/nano_module/program/scanner/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/scanner/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosScanner", name)
		ui.open()

/datum/nano_module/program/scanner/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/datum/computer_file/program/scanner/prog = program
	if(!prog?.computer)
		return data

	var/obj/item/stock_parts/computer/scanner/scanner = prog.computer.get_component(PART_SCANNER)
	if(scanner)
		data["scanner_name"] = capitalize(scanner.name)
		data["scanner_desc"] = scanner.desc
		data["scanner_ref"] = "\ref[scanner]"
		data["scanner_enabled"] = !!scanner.enabled
		data["can_run_scan"] = !!scanner.can_run_scan
		data["can_view_scan"] = !!scanner.can_view_scan
		data["can_save_scan"] = !!(scanner.can_save_scan && length(prog.data_buffer))

	data["using_scanner"] = !!prog.using_scanner
	data["check_scanning"] = !!prog.check_scanning()
	data["has_data"] = !!length(prog.data_buffer)
	data["is_rdf"] = (prog.scan_file_type == /datum/computer_file/data/rdf)

	if(!length(prog.data_buffer) && !length(prog.metadata_buffer))
		data["data_buffer"] = null
	else if(length(prog.metadata_buffer) > 0 && prog.paper_type == /obj/item/paper/bodyscan)
		data["data_buffer"] = display_medical_data(prog.metadata_buffer.Copy(), user.get_skill_value(SKILL_MEDICAL, TRUE))
	else
		data["data_buffer"] = digitalPencode2html(prog.data_buffer)

	return data

/datum/nano_module/program/scanner/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE

	var/datum/computer_file/program/scanner/prog = program
	if(!prog?.computer)
		return FALSE

	var/mob/user = ui.user
	switch(action)
		if("connect_scanner")
			var/should_connect = istext(params["connect"]) ? text2num(params["connect"]) : params["connect"]
			if(should_connect)
				if(!prog.connect_scanner())
					to_chat(user, SPAN_WARNING("Scanner installation failed."))
			else
				prog.disconnect_scanner()
			return TRUE

		if("scan")
			if(prog.check_scanning())
				prog.metadata_buffer.Cut()
				prog.paper_type = null
				var/obj/item/stock_parts/computer/scanner/scanner = prog.computer.get_component(PART_SCANNER)
				scanner?.run_scan(user, prog)
			return TRUE

		if("save")
			if(!length(prog.data_buffer))
				return FALSE
			var/obj/item/stock_parts/computer/scanner/scanner = prog.computer.get_component(PART_SCANNER)
			if(!scanner?.can_save_scan)
				return FALSE
			var/file_name = (istext(params["name"]) && length(params["name"])) ? sanitize(params["name"]) : sanitize(tgui_input_text(user, "Enter file name:", "Save Scan"))
			if(!file_name || QDELETED(src) || QDELETED(prog) || !prog.computer || tgui_status(user, state) != STATUS_INTERACTIVE)
				return TRUE
			if(!prog.save_scan(file_name))
				to_chat(user, SPAN_WARNING("Scan save failed."))
			else
				to_chat(user, SPAN_NOTICE("Scan saved as '[file_name]'."))
			return TRUE

		if("clear")
			prog.data_buffer = null
			prog.metadata_buffer.Cut()
			prog.paper_type = null
			return TRUE

	return FALSE
