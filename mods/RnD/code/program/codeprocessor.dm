#define DAIS_MAX_FIELDS 10

/datum/computer_file/program/codeprocessor
	filename = "codeprocessor"
	filedesc = "DAIS Text 3"
	extended_desc = "This program allows the editing and preview of text documents and code, this is advanced NanoWord."
	program_icon_state = "word"
	program_key_state = "atmos_key"
	size = 5
	requires_ntnet = 0
	available_on_ntnet = 1
	nanomodule_path = /datum/nano_module/program/computer_codeprocessor/
	var/browsing
	var/open_file
	var/loaded_data
	var/open_filetype
	var/list/allowed_filetypes = list("TXT", "BAT", "CFG", "DAT")
	var/code_lang
	var/code_lang_desc
	var/error
	var/is_edited
	usage_flags = PROGRAM_ALL
	category = PROG_OFFICE

/datum/computer_file/program/codeprocessor/proc/get_file_type_path(filetype)
	switch(filetype)
		if("BAT")
			return /datum/computer_file/data/coding/batch
		if("CFG")
			return /datum/computer_file/data/config
		if("DAT")
			return /datum/computer_file/data
		else
			return /datum/computer_file/data/text

/datum/computer_file/program/codeprocessor/proc/open_file(filename, obj/item/stock_parts/computer/hard_drive/disk)
	if(!computer)
		return FALSE
	var/datum/computer_file/data/F = disk ? computer.get_file(filename, disk) : computer.get_file(filename)
	if(!istype(F) || !(F.filetype in allowed_filetypes))
		return FALSE
	open_file = F.filename
	loaded_data = F.stored_data
	open_filetype = F.filetype
	if(istype(F, /datum/computer_file/data/coding/batch))
		var/datum/computer_file/data/coding/batch/batch_file = F
		code_lang = batch_file.code_lang
		code_lang_desc = batch_file.code_lang_desc
	else
		code_lang = null
		code_lang_desc = null
	is_edited = FALSE
	return TRUE

/datum/computer_file/program/codeprocessor/proc/save_file(filename)
	if(!computer)
		return FALSE
	var/datum/computer_file/existing_file = computer.get_file(filename)
	if(existing_file && (!istype(existing_file, /datum/computer_file/data) || !(existing_file.filetype in allowed_filetypes)))
		return FALSE
	var/save_type = existing_file ? existing_file.type : get_file_type_path(open_filetype)
	if(!computer.save_data_file(filename, loaded_data, save_type, existing_file?.metadata))
		return FALSE
	is_edited = FALSE
	return TRUE

/datum/computer_file/program/codeprocessor/proc/sync_content(raw_content)
	if(!istext(raw_content))
		return FALSE
	var/newtext = sanitize(replacetext(raw_content, "\n", "\[br\]"), MAX_TEXTFILE_LENGTH) || ""
	if(newtext == (loaded_data || ""))
		return TRUE
	loaded_data = newtext
	is_edited = TRUE
	return TRUE

/datum/computer_file/program/codeprocessor/proc/save_before_leaving(mob/user)
	if(!is_edited)
		return TRUE
	if(tgui_alert(user, "Would you like to save your changes first?", "Unsaved Changes", list("Yes", "No")) != "Yes")
		return can_use_editor(user)
	if(!can_use_editor(user))
		return FALSE
	if(!open_file)
		var/savename = tgui_input_text(user, "Enter file name:", "Save As")
		if(!savename || !can_use_editor(user))
			return FALSE
		open_file = sanitize(savename)
	if(!open_file || !save_file(open_file))
		error = "I/O error: Unable to save file '[open_file]'."
		return FALSE
	return TRUE

/datum/computer_file/program/codeprocessor/proc/can_use_editor(mob/user)
	return user && program_state == PROGRAM_STATE_ACTIVE && computer?.CanUseTopic(user, GLOB.default_state) == STATUS_INTERACTIVE

/datum/computer_file/program/codeprocessor/proc/get_safe_pencode()
	if(!istext(loaded_data))
		return ""
	// Older files can contain raw line breaks and editor saves can contain HTML entities.
	var/text = replacetext(loaded_data, "<br>", "\n")
	text = html_encode(html_decode(text))
	var/field_end = 1
	for(var/field in 1 to DAIS_MAX_FIELDS)
		var/field_start = findtext(text, "\[field\]", field_end)
		if(!field_start)
			break
		field_end = field_start + length("\[field\]")
	// Keep excess markers visible as text.
	return replacetext(text, "\[field\]", "&#91;field&#93;", field_end)

/datum/nano_module/program/computer_codeprocessor
	name = "DAIS Text 3"

/datum/nano_module/program/computer_codeprocessor/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/computer_codeprocessor/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosCodeProcessor", name)
		ui.open()

/datum/nano_module/program/computer_codeprocessor/proc/get_portable_drive()
	var/datum/computer_file/program/codeprocessor/PRG = program
	if(!PRG?.computer)
		return null
	var/obj/item/stock_parts/computer/hard_drive/portable/RHDD = PRG.computer.get_component(PART_DRIVE)
	if(!RHDD && istype(PRG.computer.holder, /obj/machinery/computer/modular))
		var/obj/machinery/computer/modular/modular_machine = PRG.computer.holder
		RHDD = modular_machine.portable_drive
	return RHDD

/datum/nano_module/program/computer_codeprocessor/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/datum/computer_file/program/codeprocessor/PRG = program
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
	data["filetype"] = PRG.open_filetype || "TXT"
	data["allowed_filetypes"] = PRG.allowed_filetypes
	data["max_length"] = MAX_TEXTFILE_LENGTH

	if(PRG.browsing)
		if(!PRG.computer || !HDD)
			data["error"] = "I/O ERROR: Unable to access hard drive."
			return data

		var/list/files = list()
		for(var/datum/computer_file/F in PRG.computer.get_all_files())
			if(F.filetype in PRG.allowed_filetypes)
				files += list(list(
					"name" = F.filename,
					"size" = F.size,
					"type" = F.filetype,
					"read_only" = !!F.read_only,
				))
		data["files"] = files

		var/obj/item/stock_parts/computer/hard_drive/portable/RHDD = get_portable_drive()
		data["usbconnected"] = !!RHDD
		if(RHDD)
			var/list/usbfiles = list()
			for(var/datum/computer_file/F in PRG.computer.get_all_files(disk = RHDD))
				if(F.filetype in PRG.allowed_filetypes)
					usbfiles += list(list(
						"name" = F.filename,
						"size" = F.size,
						"type" = F.filetype,
						"read_only" = !!F.read_only,
					))
			data["usbfiles"] = usbfiles
	else
		var/raw_text = PRG.loaded_data || ""
		var/plain_text = html_decode(replacetext(raw_text, "<br>", "\n"))
		plain_text = replacetext(plain_text, "\[br\]", "\n")
		data["raw_data"] = plain_text
		data["filedata"] = pencode2html(PRG.get_safe_pencode())
		if(PRG.open_filetype == "BAT")
			data["code_lang"] = PRG.code_lang
			data["code_lang_desc"] = PRG.code_lang_desc

	return data

/datum/nano_module/program/computer_codeprocessor/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE

	var/datum/computer_file/program/codeprocessor/PRG = program
	if(!PRG?.computer)
		return TRUE

	var/mob/user = ui.user
	if(!PRG.can_use_editor(user))
		return TRUE

	switch(action)
		if("PRG_txtrpeview")
			PRG.sync_content(params["content"])
			var/title = PRG.open_file ? html_encode(html_decode(PRG.open_file)) : "UNNAMED"
			show_browser(user, "<html><head><title>[title]</title></head><body>[pencode2html(PRG.get_safe_pencode())]</body></html>", "window=dais_text_preview")
			return TRUE

		if("PRG_taghelp")
			to_chat(user, "<span class='notice'>The hologram of a googly-eyed paper clip helpfully tells you:</span>")
			var/help = {"
			\[br\] : Creates a linebreak.
			\[center\] - \[/center\] : Centers the text.
			\[h1\] - \[/h1\] : First level heading.
			\[h2\] - \[/h2\] : Second level heading.
			\[h3\] - \[/h3\] : Third level heading.
			\[b\] - \[/b\] : Bold.
			\[i\] - \[/i\] : Italic.
			\[u\] - \[/u\] : Underlined.
			\[small\] - \[/small\] : Decreases the size of the text.
			\[large\] - \[/large\] : Increases the size of the text.
			\[field\] : Inserts a blank text field, which can be filled later. Useful for forms.
			\[date\] : Current station date.
			\[time\] : Current station time.
			\[list\] - \[/list\] : Begins and ends a list.
			\[*\] : A list item.
			\[hr\] : Horizontal rule.
			\[table\] - \[/table\] : Creates table using \[row\] and \[cell\] tags.
			\[grid\] - \[/grid\] : Table without visible borders, for layouts.
			\[row\] - New table row.
			\[cell\] - New table cell.
			\[logo\] - Inserts EXO logo.
			\[sierralogo\] - Inserts the NSV Sierra logo.
			\[ntlogo\] - Inserts the NT logo.
			\[bluelogo\] - Inserts the blue NT logo.
			\[solcrest\] - Inserts the SCG crest.
			\[eclogo\] - Inserts the Expeditionary Corps logo.
			\[foundlogo\] - Inserts the Cuchulain Foundation logo.
			\[daislogo\] - Inserts the Deimos Advanced Information Systems logo.
			\[xynlogo\] - Inserts the Xynergy logo.
			\[iccgseal\] - Inserts the ICCG seal
			\[fleetlogo\] - Inserts the SCG Fleet logo.
			\[ocielogo\] - Inserts the Office of Civil Investigation and Enforcement logo."}
			to_chat(user, help)
			return TRUE

		if("PRG_closebrowser")
			PRG.browsing = FALSE
			return TRUE

		if("PRG_backtomenu")
			PRG.error = null
			PRG.browsing = FALSE
			return TRUE

		if("PRG_loadmenu")
			PRG.sync_content(params["content"])
			PRG.browsing = TRUE
			return TRUE

		if("PRG_updatecontent")
			return PRG.sync_content(params["content"])

		if("PRG_openfile")
			var/target = params["name"]
			if(!istext(target) || !length(target))
				return FALSE
			if(!PRG.save_before_leaving(user))
				PRG.browsing = FALSE
				return TRUE
			PRG.browsing = FALSE
			if(params["usb"])
				var/obj/item/stock_parts/computer/hard_drive/portable/RHDD = get_portable_drive()
				if(!RHDD || !PRG.open_file(target, RHDD))
					PRG.error = "I/O error: Unable to open file '[target]'."
			else if(!PRG.open_file(target))
				PRG.error = "I/O error: Unable to open file '[target]'."
			return TRUE

		if("PRG_newfile")
			PRG.sync_content(params["content"])
			if(!PRG.save_before_leaving(user))
				return TRUE
			var/newfiletype = params["filetype"]
			if(!(newfiletype in PRG.allowed_filetypes))
				newfiletype = tgui_input_list(user, "Choose file type.", "New File", PRG.allowed_filetypes)
			if(!newfiletype || !PRG.can_use_editor(user))
				return TRUE
			var/newname = (istext(params["name"]) && length(params["name"])) ? sanitize(params["name"]) : sanitize(tgui_input_text(user, "Enter file name:", "New File"))
			if(!newname || !PRG.can_use_editor(user))
				return TRUE
			var/save_type = PRG.get_file_type_path(newfiletype)
			var/datum/computer_file/data/F = PRG.computer.create_data_file(newname, "", save_type)
			if(!istype(F))
				PRG.error = "I/O error: Unable to create file '[newname]'."
				return TRUE
			if(istype(F, /datum/computer_file/data/coding/batch))
				var/datum/computer_file/data/coding/batch/batch_file = F
				PRG.code_lang = batch_file.code_lang
				PRG.code_lang_desc = batch_file.code_lang_desc
			else
				PRG.code_lang = null
				PRG.code_lang_desc = null
			PRG.open_file = F.filename
			PRG.loaded_data = ""
			PRG.open_filetype = newfiletype
			PRG.is_edited = FALSE
			PRG.browsing = FALSE
			return TRUE

		if("PRG_saveasfile")
			PRG.sync_content(params["content"])
			var/newname = (istext(params["name"]) && length(params["name"])) ? sanitize(params["name"]) : sanitize(tgui_input_text(user, "Enter file name:", "Save As", PRG.open_file))
			if(!newname || !PRG.can_use_editor(user))
				return TRUE
			var/save_type = PRG.get_file_type_path(PRG.open_filetype)
			var/datum/computer_file/data/F = PRG.computer.create_data_file(newname, PRG.loaded_data, save_type)
			if(!istype(F))
				PRG.error = "I/O error: Unable to create file '[newname]'."
				return TRUE
			PRG.open_file = F.filename
			PRG.open_filetype = F.filetype
			PRG.is_edited = FALSE
			return TRUE

		if("PRG_savefile")
			PRG.sync_content(params["content"])
			if(!PRG.open_file)
				var/newname = sanitize(tgui_input_text(user, "Enter file name:", "Save As"))
				if(!newname || !PRG.can_use_editor(user))
					return TRUE
				var/save_type = PRG.get_file_type_path(PRG.open_filetype)
				var/datum/computer_file/data/F = PRG.computer.create_data_file(newname, PRG.loaded_data, save_type)
				if(!istype(F))
					PRG.error = "I/O error: Unable to create file '[newname]'."
					return TRUE
				PRG.open_file = F.filename
				PRG.open_filetype = F.filetype
				PRG.is_edited = FALSE
				return TRUE
			if(!PRG.save_file(PRG.open_file))
				PRG.error = "I/O error: Unable to save file '[PRG.open_file]'."
			return TRUE

		if("PRG_editfile")
			PRG.sync_content(params["content"])
			var/edited_file = PRG.open_file
			var/oldtext = html_decode(replacetext(PRG.loaded_data || "", "<br>", "\n"))
			oldtext = replacetext(oldtext, "\[br\]", "\n")
			var/raw_text = tgui_input_text(user, "Editing file '[PRG.open_file || "UNNAMED"]'. You may use most tags used in paper formatting:", "DAIS Text Editor", oldtext, MAX_TEXTFILE_LENGTH, multiline = TRUE, encode = FALSE)
			if(isnull(raw_text) || !PRG.can_use_editor(user) || PRG.open_file != edited_file)
				return TRUE
			var/newtext = sanitize(replacetext(raw_text, "\n", "\[br\]"), MAX_TEXTFILE_LENGTH)
			PRG.loaded_data = newtext || ""
			PRG.is_edited = TRUE
			return TRUE

		if("PRG_printfile")
			PRG.sync_content(params["content"])
			var/obj/item/stock_parts/computer/nano_printer/P = PRG.computer.get_component(PART_PRINTER)
			if(!P)
				PRG.error = "Missing Hardware: Your computer does not have the required hardware to complete this operation."
				return TRUE
			if(!P.print_text(PRG.get_safe_pencode()))
				PRG.error = "Hardware error: Printer was unable to print the file. It may be out of paper."
			return TRUE

	return FALSE

#undef DAIS_MAX_FIELDS
