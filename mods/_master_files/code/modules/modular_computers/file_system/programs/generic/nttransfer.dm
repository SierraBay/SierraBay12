/datum/nano_module/program/computer_nttransfer/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/computer_nttransfer/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	var/datum/computer_file/program/nttransfer/PRG = program
	if(!istype(PRG) || !PRG.computer?.on || !PRG.computer.host_status())
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosNtTransfer", name)
		ui.open()

/datum/nano_module/program/computer_nttransfer/proc/can_continue_prompt(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/computer_file/program/nttransfer/PRG = program
	if(QDELETED(src) || QDELETED(PRG) || !user || !PRG.computer?.on || !PRG.computer.host_status())
		return FALSE
	if(ui && state && tgui_status(user, state) != STATUS_INTERACTIVE)
		return FALSE
	return TRUE

/datum/nano_module/program/computer_nttransfer/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/computer_file/program/nttransfer/PRG = program
	if(!istype(PRG))
		return list()

	var/list/data = get_ntos_header_data(user)
	data["error"] = (istext(PRG.error) && length(PRG.error)) ? PRG.error : null
	data["downloading"] = FALSE
	data["uploading"] = FALSE
	data["upload_menu"] = FALSE

	if(data["error"])
		return data

	if(PRG.downloaded_file)
		data["downloading"] = TRUE
		data["download_size"] = PRG.downloaded_file.size
		data["download_progress"] = min(PRG.download_completion, PRG.downloaded_file.size)
		data["download_netspeed"] = PRG.actual_netspeed
		data["download_name"] = "[PRG.downloaded_file.filename].[PRG.downloaded_file.filetype]"
		return data

	if(PRG.provided_file)
		data["uploading"] = TRUE
		data["upload_uid"] = PRG.unique_token
		data["upload_clients"] = length(PRG.connected_clients)
		data["upload_haspassword"] = !!length(PRG.server_password)
		data["upload_filename"] = "[PRG.provided_file.filename].[PRG.provided_file.filetype]"
		return data

	if(PRG.upload_menu)
		data["upload_menu"] = TRUE
		data["upload_haspassword"] = !!length(PRG.server_password)
		var/list/all_files = list()
		if(PRG.computer)
			for(var/datum/computer_file/F in PRG.computer.get_all_files())
				all_files += list(list(
					"uid" = F.uid,
					"filename" = "[F.filename].[F.filetype]",
					"size" = F.size,
					"unsendable" = !!F.unsendable,
				))
		data["upload_filelist"] = all_files
		return data

	var/list/all_servers = list()
	for(var/datum/computer_file/program/nttransfer/P in ntnet_global.fileservers)
		if(QDELETED(P) || !P.provided_file)
			continue
		all_servers += list(list(
			"uid" = P.unique_token,
			"filename" = "[P.provided_file.filename].[P.provided_file.filetype]",
			"size" = P.provided_file.size,
			"haspassword" = !!length(P.server_password),
		))
	data["servers"] = all_servers
	return data

/datum/nano_module/program/computer_nttransfer/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/datum/computer_file/program/nttransfer/PRG = program
	var/mob/user = ui?.user
	if(!istype(PRG) || !user || !PRG.computer?.on || !PRG.computer.host_status())
		return FALSE

	switch(action)
		if("PRG_downloadfile")
			if(PRG.downloaded_file || PRG.provided_file)
				return FALSE
			var/target_uid = params["uid"]
			if(isnull(target_uid))
				return FALSE
			var/datum/computer_file/program/nttransfer/target_remote = null
			for(var/datum/computer_file/program/nttransfer/P in ntnet_global.fileservers)
				if(QDELETED(P) || !P.provided_file)
					continue
				if("[P.unique_token]" == "[target_uid]")
					target_remote = P
					break
			if(!target_remote || !target_remote.provided_file)
				PRG.error = "Network Error: Remote server is no longer available."
				return TRUE
			if(length(target_remote.server_password))
				var/pass = tgui_input_text(user, "Code 401 Unauthorized. Please enter password:", "Password Required")
				if(!can_continue_prompt(user, ui, state))
					return FALSE
				if(isnull(pass))
					return FALSE
				if(QDELETED(target_remote) || !target_remote.provided_file)
					PRG.error = "Network Error: Remote server disconnected."
					return TRUE
				if(pass != target_remote.server_password)
					PRG.error = "Incorrect Password"
					return TRUE
			if(PRG.downloaded_file || PRG.provided_file)
				return FALSE
			PRG.remote = target_remote
			PRG.download_completion = 0
			PRG.actual_netspeed = 0
			PRG.downloaded_file = target_remote.provided_file.clone()
			target_remote.connected_clients |= PRG
			return TRUE

		if("PRG_reset")
			PRG.error = ""
			PRG.upload_menu = FALSE
			PRG.finalize_download()
			if(PRG in ntnet_global.fileservers)
				ntnet_global.fileservers.Remove(PRG)
			for(var/datum/computer_file/program/nttransfer/T in PRG.connected_clients)
				if(!QDELETED(T))
					T.crash_download("Remote server has forcibly closed the connection")
			PRG.connected_clients.Cut()
			PRG.provided_file = null
			return TRUE

		if("PRG_setpassword")
			var/pass = tgui_input_text(user, "Enter new server password. Cancel to keep current, enter 'none' to disable password.", "Server Security", "none")
			if(!can_continue_prompt(user, ui, state) || isnull(pass))
				return FALSE
			if(pass == "none" || !length(pass))
				PRG.server_password = ""
			else
				PRG.server_password = pass
			return TRUE

		if("PRG_uploadfile")
			if(PRG.downloaded_file || PRG.provided_file)
				return FALSE
			var/target_uid = params["uid"]
			if(isnull(target_uid))
				return FALSE
			for(var/datum/computer_file/F in PRG.computer.get_all_files())
				if("[F.uid]" == "[target_uid]")
					if(F.unsendable)
						PRG.error = "I/O Error: File locked."
						return TRUE
					PRG.provided_file = F
					PRG.upload_menu = FALSE
					ntnet_global.fileservers |= PRG
					return TRUE
			PRG.error = "I/O Error: Unable to locate file on hard drive."
			return TRUE

		if("PRG_uploadmenu")
			if(PRG.downloaded_file || PRG.provided_file)
				return FALSE
			PRG.upload_menu = TRUE
			return TRUE

	return FALSE
