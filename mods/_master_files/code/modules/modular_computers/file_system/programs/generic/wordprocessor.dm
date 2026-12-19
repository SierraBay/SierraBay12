/datum/computer_file/program/wordprocessor/proc/open_file_from_disk(filename, obj/item/stock_parts/computer/hard_drive/disk)
	if(!computer)
		return FALSE
	var/datum/computer_file/data/F = disk ? computer.get_file(filename, disk) : computer.get_file(filename)
	if(istype(F))
		open_file = F.filename
		loaded_data = F.stored_data
		is_edited = FALSE
		return TRUE
	return FALSE

/datum/nano_module/program/computer_wordprocessor/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/computer_wordprocessor/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosWordProcessor", name)
		ui.open()

/datum/nano_module/program/computer_wordprocessor/proc/get_portable_drive()
	var/datum/computer_file/program/wordprocessor/PRG = program
	if(!PRG?.computer)
		return null
	var/obj/item/stock_parts/computer/hard_drive/portable/RHDD = PRG.computer.get_component(PART_DRIVE)
	if(!RHDD && istype(PRG.computer.holder, /obj/machinery/computer/modular))
		var/obj/machinery/computer/modular/modular_machine = PRG.computer.holder
		RHDD = modular_machine.portable_drive
	return RHDD

/datum/nano_module/program/computer_wordprocessor/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/datum/computer_file/program/wordprocessor/PRG = program
	if(!PRG)
		return data

	if(PRG.error)
		data["error"] = PRG.error

	var/obj/item/stock_parts/computer/hard_drive/HDD = PRG.computer ? PRG.computer.get_component(PART_HDD) : null
	data["has_hdd"] = !!HDD
	data["has_printer"] = !!(PRG.computer && PRG.computer.get_component(PART_PRINTER))
	data["browsing"] = !!PRG.browsing
	data["open_file"] = PRG.open_file
	data["is_edited"] = !!PRG.is_edited
	data["filename"] = PRG.open_file ? (PRG.is_edited ? "[PRG.open_file]*" : PRG.open_file) : "UNNAMED"
	data["max_length"] = MAX_TEXTFILE_LENGTH

	if(PRG.browsing)
		if(!PRG.computer || !HDD)
			data["error"] = "I/O ERROR: Unable to access hard drive."
			return data

		var/list/files = list()
		for(var/datum/computer_file/F in PRG.computer.get_all_files())
			if(F.filetype == "TXT")
				files += list(list(
					"name" = F.filename,
					"size" = F.size,
					"read_only" = !!F.read_only,
				))
		data["files"] = files

		var/obj/item/stock_parts/computer/hard_drive/portable/RHDD = get_portable_drive()
		data["usbconnected"] = !!RHDD
		if(RHDD)
			var/list/usbfiles = list()
			for(var/datum/computer_file/F in PRG.computer.get_all_files(disk = RHDD))
				if(F.filetype == "TXT")
					usbfiles += list(list(
						"name" = F.filename,
						"size" = F.size,
						"read_only" = !!F.read_only,
					))
			data["usbfiles"] = usbfiles
	else
		var/raw_text = PRG.loaded_data || ""
		var/plain_text = html_decode(raw_text)
		plain_text = replacetext(plain_text, "\[br\]", "\n")
		data["raw_data"] = plain_text
		data["filedata"] = digitalPencode2html(sanitize(raw_text, MAX_TEXTFILE_LENGTH, FALSE))

	return data

/datum/nano_module/program/computer_wordprocessor/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE

	var/datum/computer_file/program/wordprocessor/PRG = program
	if(!PRG?.computer)
		return TRUE

	var/mob/user = ui.user
	switch(action)
		if("PRG_txtrpeview")
			if(istext(params["content"]))
				var/newtext = sanitize(replacetext(params["content"], "\n", "\[br\]"), MAX_TEXTFILE_LENGTH)
				PRG.loaded_data = newtext || ""
				PRG.is_edited = TRUE
			show_browser(user, "<HTML><HEAD><TITLE>[PRG.open_file || "UNNAMED"]</TITLE></HEAD>[digitalPencode2html(PRG.loaded_data)]</BODY></HTML>", "window=[PRG.open_file || "nanoword_preview"]")
			return TRUE

		if("PRG_taghelp")
			var/datum/codex_entry/entry = SScodex.get_codex_entry("pen")
			if(entry)
				SScodex.present_codex_entry(user, entry)
			return TRUE

		if("PRG_closebrowser")
			PRG.browsing = FALSE
			return TRUE

		if("PRG_backtomenu")
			PRG.error = null
			return TRUE

		if("PRG_loadmenu")
			PRG.browsing = TRUE
			return TRUE

		if("PRG_updatecontent")
			if(!istext(params["content"]))
				return FALSE
			var/newtext = sanitize(replacetext(params["content"], "\n", "\[br\]"), MAX_TEXTFILE_LENGTH)
			PRG.loaded_data = newtext || ""
			PRG.is_edited = TRUE
			return TRUE

		if("PRG_openfile")
			var/target = params["name"]
			if(!istext(target) || !length(target))
				return FALSE
			if(PRG.is_edited)
				if(tgui_alert(user, "Would you like to save your changes first?", "Unsaved Changes", list("Yes", "No")) == "Yes")
					if(!PRG.open_file)
						var/savename = tgui_input_text(user, "Enter file name:", "Save As")
						if(!savename || !PRG.computer)
							return TRUE
						PRG.open_file = sanitize(savename)
					if(!PRG.save_file(PRG.open_file))
						PRG.error = "I/O error: Unable to save file '[PRG.open_file]'."
						PRG.browsing = FALSE
						return TRUE
			PRG.browsing = FALSE
			if(params["usb"])
				var/obj/item/stock_parts/computer/hard_drive/portable/RHDD = get_portable_drive()
				if(!RHDD || !PRG.open_file_from_disk(target, RHDD))
					PRG.error = "I/O error: Unable to open file '[target]'."
			else if(!PRG.open_file(target))
				PRG.error = "I/O error: Unable to open file '[target]'."
			return TRUE

		if("PRG_newfile")
			if(PRG.is_edited)
				if(tgui_alert(user, "Would you like to save your changes first?", "Unsaved Changes", list("Yes", "No")) == "Yes")
					if(!PRG.open_file)
						var/savename = tgui_input_text(user, "Enter file name:", "Save As")
						if(!savename || !PRG.computer)
							return TRUE
						PRG.open_file = sanitize(savename)
					if(!PRG.save_file(PRG.open_file))
						PRG.error = "I/O error: Unable to save file '[PRG.open_file]'."
						return TRUE
			var/newname
			if(istext(params["name"]) && length(params["name"]))
				newname = sanitize(params["name"])
			else
				newname = tgui_input_text(user, "Enter file name:", "New File")
			if(!newname || !PRG.computer)
				return TRUE
			var/datum/computer_file/data/F = PRG.create_file(newname)
			if(!istype(F))
				PRG.error = "I/O error: Unable to create file '[newname]'."
				return TRUE
			PRG.open_file = F.filename
			PRG.loaded_data = ""
			PRG.is_edited = FALSE
			PRG.browsing = FALSE
			return TRUE

		if("PRG_saveasfile")
			if(istext(params["content"]))
				PRG.loaded_data = sanitize(replacetext(params["content"], "\n", "\[br\]"), MAX_TEXTFILE_LENGTH) || ""
			var/newname
			if(istext(params["name"]) && length(params["name"]))
				newname = sanitize(params["name"])
			else
				newname = tgui_input_text(user, "Enter file name:", "Save As", PRG.open_file)
			if(!newname || !PRG.computer)
				return TRUE
			var/datum/computer_file/data/F = PRG.create_file(newname, PRG.loaded_data)
			if(!istype(F))
				PRG.error = "I/O error: Unable to create file '[newname]'."
				return TRUE
			PRG.open_file = F.filename
			return TRUE

		if("PRG_savefile")
			if(istext(params["content"]))
				PRG.loaded_data = sanitize(replacetext(params["content"], "\n", "\[br\]"), MAX_TEXTFILE_LENGTH) || ""
			if(!PRG.open_file)
				var/newname = tgui_input_text(user, "Enter file name:", "Save As")
				if(!newname || !PRG.computer)
					return TRUE
				PRG.open_file = sanitize(newname)
			if(!PRG.save_file(PRG.open_file))
				PRG.error = "I/O error: Unable to save file '[PRG.open_file]'."
			return TRUE

		if("PRG_editfile")
			var/oldtext = html_decode(PRG.loaded_data)
			oldtext = replacetext(oldtext, "\[br\]", "\n")
			var/raw_text = tgui_input_text(user, "Editing file '[PRG.open_file || "UNNAMED"]'. You may use most tags used in paper formatting:", "Text Editor", oldtext, MAX_TEXTFILE_LENGTH, multiline = TRUE, encode = FALSE)
			if(isnull(raw_text) || !PRG.computer)
				return TRUE
			var/newtext = sanitize(replacetext(raw_text, "\n", "\[br\]"), MAX_TEXTFILE_LENGTH)
			PRG.loaded_data = newtext || ""
			PRG.is_edited = TRUE
			return TRUE

		if("PRG_printfile")
			if(istext(params["content"]))
				PRG.loaded_data = sanitize(replacetext(params["content"], "\n", "\[br\]"), MAX_TEXTFILE_LENGTH) || ""
			if(!PRG.computer.print_paper(digitalPencode2html(PRG.loaded_data), PRG.open_file))
				PRG.error = "Hardware error: Printer missing or out of paper."
			return TRUE

	return FALSE
