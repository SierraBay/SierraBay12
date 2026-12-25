/datum/computer_file/program/ntnetdownload/Topic(href, href_list)
	if(..())
		return TOPIC_HANDLED
	if(href_list["PRG_downloadfile"])
		handle_download_action("PRG_downloadfile", href_list["PRG_downloadfile"], usr)
		return TOPIC_HANDLED
	if(href_list["PRG_removequeued"])
		handle_download_action("PRG_removequeued", href_list["PRG_removequeued"], usr)
		return TOPIC_HANDLED
	if(href_list["PRG_abortdownload"])
		handle_download_action("PRG_abortdownload", null, usr)
		return TOPIC_HANDLED
	if(href_list["PRG_reseterror"])
		handle_download_action("PRG_reseterror", null, usr)
		return TOPIC_HANDLED
	return TOPIC_NOACTION

/datum/computer_file/program/ntnetdownload/proc/handle_download_action(action, target_name, mob/user)
	var/datum/extension/interactive/ntos/os = computer
	if(!os)
		return FALSE
	switch(action)
		if("PRG_downloadfile")
			if(downloaderror)
				return FALSE
			if(!istext(target_name) || !length(target_name))
				return FALSE
			var/datum/computer_file/program/target_prog = ntnet_global?.find_ntnet_file_by_name(target_name)
			if(!istype(target_prog))
				return FALSE
			if(target_prog.available_on_syndinet && !os.emagged())
				return FALSE
			if(!target_prog.is_supported_by_hardware(os.get_hardware_flag()))
				return FALSE
			if(target_prog.requires_access_to_download && user && !target_prog.can_run(user))
				return FALSE
			var/skill = user ? user.get_skill_value(SKILL_COMPUTER) : SKILL_UNSKILLED
			if(!downloaded_file)
				begin_file_download(target_name, skill)
				return !!downloaded_file
			if(check_file_download(target_name) && !downloads_queue.Find(target_name) && downloaded_file.filename != target_name)
				downloads_queue[target_name] = skill
				return TRUE
			return FALSE
		if("PRG_removequeued")
			if(!istext(target_name) || !(target_name in downloads_queue))
				return FALSE
			downloads_queue.Remove(target_name)
			return TRUE
		if("PRG_abortdownload")
			if(!downloaded_file)
				return FALSE
			abort_file_download()
			return TRUE
		if("PRG_reseterror")
			if(!downloaderror)
				return FALSE
			download_completion = 0
			download_netspeed = 0
			downloaded_file = null
			downloaderror = ""
			ui_header = "downloader_finished.gif"
			return TRUE
	return FALSE

/datum/nano_module/program/computer_ntnetdownload/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/computer_ntnetdownload/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	var/datum/computer_file/program/ntnetdownload/prog = program
	if(!istype(prog) || !prog.computer?.on || !prog.computer.host_status())
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosNetDownloader", "NTNet Download Program")
		ui.open()

/datum/nano_module/program/computer_ntnetdownload/tgui_static_data(mob/user)
	var/list/data = list()
	data["PC_stationdate"] = stationdate2text()
	return data

/datum/nano_module/program/computer_ntnetdownload/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/computer_file/program/ntnetdownload/prog = program
	if(!istype(prog) || !prog.computer)
		return list()
	var/datum/extension/interactive/ntos/os = prog.computer
	var/list/data = get_ntos_header_data(user)

	data["error"] = prog.downloaderror ? prog.downloaderror : null
	data["downloadname"] = prog.downloaded_file ? prog.downloaded_file.filename : null
	data["downloaddesc"] = prog.downloaded_file ? prog.downloaded_file.filedesc : null
	data["downloadsize"] = prog.downloaded_file ? prog.downloaded_file.size : 0
	data["downloadspeed"] = prog.downloaded_file ? prog.download_netspeed : 0
	data["downloadcompletion"] = prog.downloaded_file ? round(prog.download_completion, 0.1) : 0

	data["disk_size"] = os.max_disk_capacity()
	data["disk_used"] = os.used_disk_capacity()

	var/hw_flag = os.get_hardware_flag()
	var/list/all_entries = list()
	for(var/category in ntnet_global?.available_software_by_category)
		var/list/category_list = list()
		for(var/datum/computer_file/program/P in ntnet_global.available_software_by_category[category])
			if(!P.can_run(user) && P.requires_access_to_download)
				continue
			if(!P.is_supported_by_hardware(hw_flag))
				continue
			category_list += list(list(
				"filename" = P.filename,
				"filedesc" = P.filedesc,
				"fileinfo" = P.extended_desc,
				"size" = P.size,
				"icon" = P.program_menu_icon,
				"installed" = !!os.get_file(P.filename),
			))
		if(length(category_list))
			all_entries += list(list(
				"category" = category,
				"programs" = category_list,
			))

	data["downloadable_programs"] = all_entries

	var/emagged = !!os.emagged()
	var/list/hacked_programs = list()
	if(emagged)
		for(var/datum/computer_file/program/P in ntnet_global?.available_antag_software)
			hacked_programs += list(list(
				"filename" = P.filename,
				"filedesc" = P.filedesc,
				"fileinfo" = P.extended_desc,
				"size" = P.size,
				"icon" = P.program_menu_icon,
				"installed" = !!os.get_file(P.filename),
			))
	data["hackedavailable"] = emagged && length(hacked_programs) > 0
	data["hacked_programs"] = hacked_programs

	var/list/queue = list()
	for(var/item in prog.downloads_queue)
		queue += item
	data["downloads_queue"] = queue
	return data

/datum/nano_module/program/computer_ntnetdownload/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/datum/computer_file/program/ntnetdownload/prog = program
	if(!istype(prog) || !prog.computer)
		return FALSE
	var/target_name = params?["filename"]
	if(isnull(target_name))
		target_name = params?["name"]
	if(!prog.handle_download_action(action, target_name, ui.user))
		return FALSE
	prog.computer.handle_interact_feedback(ui.user)
	return TRUE
