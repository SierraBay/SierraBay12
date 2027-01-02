/datum/computer_file/program/filemanager
	filename = "filemanager"
	filedesc = "NTOS File Manager"
	extended_desc = "This program allows management of files."
	program_icon_state = "generic"
	program_key_state = "generic_key"
	program_menu_icon = "folder-collapsed"
	size = 8
	processing_size = 0.5
	requires_ntnet = FALSE
	available_on_ntnet = FALSE
	undeletable = TRUE
	nanomodule_path = /datum/nano_module/program/computer_filemanager
	var/open_file
	var/error
	usage_flags = PROGRAM_ALL
	category = PROG_UTIL
/*
/datum/computer_file/program/filemanager/Topic(href, href_list)
	if(..())
		return TOPIC_HANDLED

	if(href_list["PRG_openfile"])
		. = TOPIC_HANDLED
		open_file = href_list["PRG_openfile"]
	if(href_list["PRG_newtextfile"])
		. = TOPIC_HANDLED
		var/newname = sanitize(input(usr, "Enter file name or leave blank to cancel:", "File rename"))
		if(!newname)
			return
		if(!computer.create_data_file(newname, file_type = /datum/computer_file/data/text))
			error = "File error: Unable to create file on disk."
			return
	if(href_list["PRG_deletefile"])
		. = TOPIC_HANDLED
		computer.delete_file(href_list["PRG_deletefile"])
	if(href_list["PRG_clone"])
		. = TOPIC_HANDLED
		computer.clone_file(href_list["PRG_clone"])
	if(href_list["PRG_rename"])
		. = TOPIC_HANDLED
		var/newname = sanitize(input(usr, "Enter new file name:", "File rename", href_list["PRG_rename"]))
		if(!newname)
			return
		if(!computer.rename_file(href_list["PRG_rename"], newname))
			error = "File error: Unable to rename file."
			return
	if(href_list["PRG_usbdeletefile"])
		. = TOPIC_HANDLED
		if(istype(computer.holder, /obj/machinery/computer/modular))
			var/obj/machinery/computer/modular/modular_machine = computer.holder
			computer.delete_file(href_list["PRG_usbdeletefile"], modular_machine.portable_drive)
		else
			computer.delete_file(href_list["PRG_usbdeletefile"], computer.get_component(PART_DRIVE))
	if(href_list["PRG_copytousb"])
		. = TOPIC_HANDLED
		if(istype(computer.holder, /obj/machinery/computer/modular))
			var/obj/machinery/computer/modular/modular_machine = computer.holder
			computer.copy_between_disks(href_list["PRG_copytousb"], computer.get_component(PART_HDD), modular_machine.portable_drive)
		else
			computer.copy_between_disks(href_list["PRG_copytousb"], computer.get_component(PART_HDD), computer.get_component(PART_DRIVE))
	if(href_list["PRG_copyfromusb"])
		. = TOPIC_HANDLED
		if(istype(computer.holder, /obj/machinery/computer/modular))
			var/obj/machinery/computer/modular/modular_machine = computer.holder
			computer.copy_between_disks(href_list["PRG_copyfromusb"], modular_machine.portable_drive, computer.get_component(PART_HDD))
		else
			computer.copy_between_disks(href_list["PRG_copyfromusb"], computer.get_component(PART_DRIVE), computer.get_component(PART_HDD))
	if(href_list["PRG_closefile"])
		. = TOPIC_HANDLED
		open_file = null
		error = null
	if(href_list["PRG_edit"])
		. = TOPIC_HANDLED
		if(!open_file)
			return
		var/datum/computer_file/data/F = computer.get_file(open_file)
		if(!istype(F))
			return
		if(F.do_not_edit && (alert("WARNING: This file is not compatible with editor. Editing it may result in permanently corrupted formatting or damaged data consistency. Edit anyway?", "Incompatible File", "No", "Yes") == "No"))
			return
		if(F.read_only)
			error = "This file is read only. You cannot edit it."
			return

		var/oldtext = html_decode(F.stored_data)
		oldtext = replacetext(oldtext, "\[br\]", "\n")

		var/newtext = sanitize(replacetext(input(usr, "Editing file [open_file]. You may use most tags used in paper formatting:", "Text Editor", oldtext) as message|null, "\n", "\[br\]"), MAX_TEXTFILE_LENGTH)
		if(!newtext)
			return

		computer.update_data_file(F.filename, newtext, F.type, replace_content = TRUE)
	if(href_list["PRG_printfile"])
		. = TOPIC_HANDLED
		if(!open_file)
			return
		var/datum/computer_file/data/F = computer.get_file(open_file)
//[SIERRA-EDIT]
		var/datum/computer_file/binary/photo/P = computer.get_file(open_file)
		var/datum/computer_file/data/bodyscan/B = computer.get_file(open_file)
		if(istype(B))
			if(!computer.print_bodyscan())
				error = "Hardware error: Unable to print the file."
				return
			else
				var/obj/item/paper/bodyscan/paper =	new /obj/item/paper/bodyscan(usr.loc, "Printout error.", "Body scan report - [B.filename]", B.generate_print_data())
				paper.metadata = B.stored_data
		else if(istype(F))
			if(!computer.print_paper(F.generate_file_data(),F.filename,F.papertype, F.metadata))
				error = "Hardware error: Unable to print the file."
				return
		if(istype(P))
			if(!computer.print_photo(P.photo, P.filename))
				error = "Hardware error: Unable to print the photo."
				return
//[/SIERRA-EDIT]
	if(.)
		SSnano.update_uis(NM)
*/
/datum/nano_module/program/computer_filemanager
	name = "NTOS File Manager"

/datum/nano_module/program/computer_filemanager/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/computer_filemanager/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosFileManager", name)
		ui.open()

/datum/nano_module/program/computer_filemanager/proc/get_portable_drive()
	var/datum/computer_file/program/filemanager/PRG = program
	if(!PRG?.computer)
		return null
	var/obj/item/stock_parts/computer/hard_drive/portable/RHDD = PRG.computer.get_component(PART_DRIVE)
	if(!RHDD && istype(PRG.computer.holder, /obj/machinery/computer/modular))
		var/obj/machinery/computer/modular/modular_machine = PRG.computer.holder
		RHDD = modular_machine.portable_drive
	return RHDD

/datum/nano_module/program/computer_filemanager/proc/serialize_file_entry(datum/computer_file/F)
	var/is_data = istype(F, /datum/computer_file/data)
	var/is_photo = istype(F, /datum/computer_file/binary/photo)
	var/is_program = istype(F, /datum/computer_file/program)
	return list(
		"name" = F.filename,
		"type" = F.filetype,
		"size" = F.size,
		"undeletable" = F.undeletable,
		"read_only" = F.read_only,
		"is_data" = is_data,
		"is_photo" = is_photo,
		"is_program" = is_program,
		"viewable" = (is_data || is_photo),
	)

/datum/nano_module/program/computer_filemanager/tgui_data(mob/user)
	var/list/data = get_ntos_header_data(user)
	var/datum/computer_file/program/filemanager/PRG = program
	if(!PRG)
		return data

	// [SIERRA-EDIT]
	// Explicitly send nullable fields so backend/update clears stale open-file/error state in Redux.
	data["error"] = PRG.error
	data["filename"] = null
	data["open_name"] = null
	data["open_readonly"] = FALSE
	data["filedata"] = null
	data["photodata"] = null
	data["photo_asset"] = null
	// [/SIERRA-EDIT]

	var/obj/item/stock_parts/computer/hard_drive/HDD = PRG.computer ? PRG.computer.get_component(PART_HDD) : null
	if(!PRG.computer || !HDD)
		data["error"] = "I/O ERROR: Unable to access hard drive."
		return data

	data["hdd_name"] = HDD.name
	data["hdd_used"] = HDD.used_capacity
	data["hdd_max"] = HDD.max_capacity
	data["hdd_readonly"] = HDD.read_only
	data["has_printer"] = !!PRG.computer.get_component(PART_PRINTER)

	var/list/files = list()
	for(var/datum/computer_file/F in PRG.computer.get_all_files())
		files += list(serialize_file_entry(F))
	data["files"] = files

	var/obj/item/stock_parts/computer/hard_drive/portable/RHDD = get_portable_drive()
	data["usbconnected"] = !!RHDD
	if(RHDD)
		data["usb_name"] = RHDD.name
		data["usb_used"] = RHDD.used_capacity
		data["usb_max"] = RHDD.max_capacity
		data["usb_readonly"] = RHDD.read_only
		var/list/usbfiles = list()
		for(var/datum/computer_file/F in PRG.computer.get_all_files(disk = RHDD))
			usbfiles += list(serialize_file_entry(F))
		data["usbfiles"] = usbfiles

	if(PRG.open_file)
		var/datum/computer_file/data/F = PRG.computer.get_file(PRG.open_file)
		var/datum/computer_file/binary/photo/P = PRG.computer.get_file(PRG.open_file)
		var/datum/computer_file/data/bodyscan/B = PRG.computer.get_file(PRG.open_file)
		if(istype(B))
			data["filename"] = "[B.filename].[B.filetype]"
			data["open_name"] = B.filename
			data["open_readonly"] = TRUE
			data["filedata"] = B.generate_file_data(user, B.stored_data)
		else if(istype(P))
			data["filename"] = "[P.filename].[P.filetype]"
			data["open_name"] = P.filename
			data["open_readonly"] = TRUE
			data["photodata"] = P.generate_photo_data(user, P.photo)
			data["photo_asset"] = P.assetname
		else if(istype(F))
			data["filename"] = "[F.filename].[F.filetype]"
			data["open_name"] = F.filename
			data["open_readonly"] = F.read_only
			data["filedata"] = F.generate_file_data(user)
		else
			data["error"] = "I/O ERROR: Unable to open file."

	return data

/datum/nano_module/program/computer_filemanager/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE

	var/datum/computer_file/program/filemanager/PRG = program
	if(!PRG?.computer)
		return TRUE

	var/mob/user = ui.user
	switch(action)
		if("PRG_openfile")
			var/target = params["name"]
			if(!istext(target) || !length(target))
				return TRUE
			PRG.open_file = target
			PRG.error = null
			return TRUE

		if("PRG_closefile")
			PRG.open_file = null
			PRG.error = null
			return TRUE

		if("PRG_clearerror")
			PRG.error = null
			return TRUE

		if("PRG_newtextfile")
			var/newname
			if(istext(params["name"]) && length(params["name"]))
				newname = sanitize(params["name"])
			else
				newname = tgui_input_text(user, "Enter file name or leave blank to cancel:", "New Text File")
			if(!newname || !PRG.computer)
				return TRUE
			if(!PRG.computer.create_data_file(newname, file_type = /datum/computer_file/data/text))
				PRG.error = "File error: Unable to create file on disk."
			return TRUE

		if("PRG_deletefile")
			var/target = params["name"]
			if(!istext(target) || !length(target))
				return TRUE
			if(PRG.open_file == target)
				PRG.open_file = null
			PRG.computer.delete_file(target)
			return TRUE

		if("PRG_clone")
			var/target = params["name"]
			if(!istext(target) || !length(target))
				return TRUE
			PRG.computer.clone_file(target)
			return TRUE

		if("PRG_rename")
			var/target = params["name"]
			if(!istext(target) || !length(target))
				return TRUE
			var/newname
			if(istext(params["new_name"]) && length(params["new_name"]))
				newname = sanitize(params["new_name"])
			else
				newname = tgui_input_text(user, "Enter new file name:", "File Rename", target)
			if(!newname || !PRG.computer)
				return TRUE
			if(!PRG.computer.rename_file(target, newname))
				PRG.error = "File error: Unable to rename file."
			else if(PRG.open_file == target)
				PRG.open_file = newname
			return TRUE

		if("PRG_usbdeletefile")
			var/target = params["name"]
			if(!istext(target) || !length(target))
				return TRUE
			var/obj/item/stock_parts/computer/hard_drive/portable/RHDD = get_portable_drive()
			if(RHDD)
				PRG.computer.delete_file(target, RHDD)
			return TRUE

		if("PRG_copytousb")
			var/target = params["name"]
			if(!istext(target) || !length(target))
				return TRUE
			var/obj/item/stock_parts/computer/hard_drive/portable/RHDD = get_portable_drive()
			if(RHDD)
				PRG.computer.copy_between_disks(target, PRG.computer.get_component(PART_HDD), RHDD)
			return TRUE

		if("PRG_copyfromusb")
			var/target = params["name"]
			if(!istext(target) || !length(target))
				return TRUE
			var/obj/item/stock_parts/computer/hard_drive/portable/RHDD = get_portable_drive()
			if(RHDD)
				PRG.computer.copy_between_disks(target, RHDD, PRG.computer.get_component(PART_HDD))
			return TRUE

		if("PRG_edit")
			var/target = istext(params["name"]) && length(params["name"]) ? params["name"] : PRG.open_file
			if(!target)
				return TRUE
			var/datum/computer_file/data/F = PRG.computer.get_file(target)
			if(!istype(F))
				return TRUE
			if(F.do_not_edit && tgui_alert(user, "WARNING: This file is not compatible with editor. Editing it may result in permanently corrupted formatting or damaged data consistency. Edit anyway?", "Incompatible File", list("No", "Yes")) != "Yes")
				return TRUE
			if(!PRG.computer)
				return TRUE
			F = PRG.computer.get_file(target)
			if(!istype(F))
				return TRUE
			if(F.read_only)
				PRG.error = "This file is read only. You cannot edit it."
				return TRUE

			var/oldtext = html_decode(F.stored_data)
			oldtext = replacetext(oldtext, "\[br\]", "\n")

			var/raw_text = tgui_input_text(user, "Editing file [target]. You may use most tags used in paper formatting:", "Text Editor", oldtext, MAX_TEXTFILE_LENGTH, multiline = TRUE, encode = FALSE)
			if(isnull(raw_text) || !PRG.computer)
				return TRUE
			var/newtext = sanitize(replacetext(raw_text, "\n", "\[br\]"), MAX_TEXTFILE_LENGTH)
			if(!newtext)
				return TRUE

			PRG.computer.update_data_file(F.filename, newtext, F.type, replace_content = TRUE)
			return TRUE

		if("PRG_printfile")
			var/target = istext(params["name"]) && length(params["name"]) ? params["name"] : PRG.open_file
			if(!target)
				return TRUE
			var/datum/computer_file/data/F = PRG.computer.get_file(target)
			var/datum/computer_file/binary/photo/P = PRG.computer.get_file(target)
			var/datum/computer_file/data/bodyscan/B = PRG.computer.get_file(target)
			if(istype(B))
				if(!PRG.computer.print_bodyscan())
					PRG.error = "Hardware error: Unable to print the file."
				else
					var/obj/item/paper/bodyscan/paper = new /obj/item/paper/bodyscan(user.loc, "Printout error.", "Body scan report - [B.filename]", B.generate_print_data())
					paper.metadata = B.stored_data
			else if(istype(F))
				if(!PRG.computer.print_paper(F.generate_file_data(user), F.filename, F.papertype, F.metadata))
					PRG.error = "Hardware error: Unable to print the file."
			else if(istype(P))
				if(!PRG.computer.print_photo(P.photo, P.filename))
					PRG.error = "Hardware error: Unable to print the photo."
			return TRUE
