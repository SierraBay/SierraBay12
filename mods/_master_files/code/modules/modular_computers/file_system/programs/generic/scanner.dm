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
