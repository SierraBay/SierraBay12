var/global/nttransfer_uid = 0

/datum/computer_file/program/nttransfer
	filename = "nttransfer"
	filedesc = "NTNet P2P Transfer Client"
	extended_desc = "This program allows for simple file transfer via direct peer to peer connection."
	program_icon_state = "comm_logs"
	program_key_state = "generic_key"
	program_menu_icon = "transferthick-e-w"
	size = 7
	requires_ntnet = TRUE
	requires_ntnet_feature = NTNET_PEERTOPEER
	network_destination = "other device via P2P tunnel"
	available_on_ntnet = TRUE
	nanomodule_path = /datum/nano_module/program/computer_nttransfer
	category = PROG_UTIL

	/// Error message
	var/error = ""
	/// Optional password to download the file.
	var/server_password = ""
	/// File which is provided to clients.
	var/datum/computer_file/provided_file = null
	/// File which is being downloaded
	var/datum/computer_file/downloaded_file = null
	/// List of connected clients.
	var/list/connected_clients = list()
	/// Client var, specifies who are we downloading from.
	var/datum/computer_file/program/nttransfer/remote
	/// Download progress in GQ
	var/download_completion = 0
	/// Displayed in the UI, this is the actual transfer speed.
	var/actual_netspeed = 0
	/// UID of this program
	var/unique_token
	/// Whether we show the program list and upload menu
	var/upload_menu = FALSE

/datum/computer_file/program/nttransfer/New()
	unique_token = nttransfer_uid
	nttransfer_uid++
	..()

/datum/computer_file/program/nttransfer/process_tick()
	..()
	// Server mode
	if(provided_file)
		for(var/datum/computer_file/program/nttransfer/C in connected_clients)
			// Transfer speed is limited by device which uses slower connectivity.
			// We can have multiple clients downloading at same time, but let's assume we use some sort of multicast transfer
			// so they can all run on same speed.
			C.actual_netspeed = min(C.get_ntnet_speed(), get_ntnet_speed())
			C.download_completion += C.actual_netspeed
			if(C.download_completion >= provided_file.size)
				C.finish_download()
	else if(downloaded_file) // Client mode
		if(!remote)
			crash_download("Connection to remote server lost")

/// Returns the current ntnet speed of the computer the program is running on. NTTransfer needs to be able to get the speed from instances on other computers.
/datum/computer_file/program/nttransfer/proc/get_ntnet_speed()
	if(computer)
		return computer.get_ntnet_speed(computer.get_ntnet_status())
	return 0

/datum/computer_file/program/nttransfer/on_shutdown(forced = FALSE)
	if(downloaded_file) // Client mode, clean up variables for next use
		finalize_download()

	if(provided_file) // Server mode, disconnect all clients
		for(var/datum/computer_file/program/nttransfer/P in connected_clients)
			P.crash_download("Connection terminated by remote server")
		downloaded_file = null
	..(forced)

/// Finishes download and attempts to store the file on HDD
/datum/computer_file/program/nttransfer/proc/finish_download()
	if(!computer || !computer.create_file(downloaded_file))
		error = "I/O Error: Unable to save file. Check your hard drive and try again."
	finalize_download()

/// Crashes the download and displays specific error message
/datum/computer_file/program/nttransfer/proc/crash_download(message)
	error = message ? message : "An unknown error has occured during download"
	finalize_download()

/// Cleans up variables for next use
/datum/computer_file/program/nttransfer/proc/finalize_download()
	if(remote)
		remote.connected_clients.Remove(src)
	downloaded_file = null
	remote = null
	download_completion = 0


/datum/nano_module/program/computer_nttransfer
	name = "NTNet P2P Transfer Client"

/datum/nano_module/program/computer_nttransfer/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/computer_file/program/nttransfer/Topic(href, href_list)
	if(..())
		return TOPIC_HANDLED
	if(href_list["PRG_downloadfile"])
		. = TOPIC_HANDLED
		for(var/datum/computer_file/program/nttransfer/P in ntnet_global.fileservers)
			if("[P.unique_token]" == href_list["PRG_downloadfile"])
				remote = P
				break
		if(!remote || !remote.provided_file)
			return
		if(remote.server_password)
			var/pass = sanitize(input(usr, "Code 401 Unauthorized. Please enter password:", "Password required"))
			if(pass != remote.server_password)
				error = "Incorrect Password"
				return
		downloaded_file = remote.provided_file.clone()
		remote.connected_clients.Add(src)
		return
	if(href_list["PRG_reset"])
		. = TOPIC_HANDLED
		error = ""
		upload_menu = FALSE
		finalize_download()
		if(src in ntnet_global.fileservers)
			ntnet_global.fileservers.Remove(src)
		for(var/datum/computer_file/program/nttransfer/T in connected_clients)
			T.crash_download("Remote server has forcibly closed the connection")
		provided_file = null
		return
	if(href_list["PRG_setpassword"])
		. = TOPIC_HANDLED
		var/pass = sanitize(input(usr, "Enter new server password. Leave blank to cancel, input 'none' to disable password.", "Server security", "none"))
		if(!pass)
			return
		if(pass == "none")
			server_password = ""
			return
		server_password = pass
		return
	if(href_list["PRG_uploadfile"])
		. = TOPIC_HANDLED
		for(var/datum/computer_file/F in computer.get_all_files())
			if("[F.uid]" == href_list["PRG_uploadfile"])
				if(F.unsendable)
					error = "I/O Error: File locked."
					return
				provided_file = F
				ntnet_global.fileservers.Add(src)
				return
		error = "I/O Error: Unable to locate file on hard drive."
		return
	if(href_list["PRG_uploadmenu"])
		upload_menu = TRUE
		return TOPIC_HANDLED
	return TOPIC_NOACTION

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
