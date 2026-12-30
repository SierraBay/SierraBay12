/datum/computer_file/program/ntnetmonitor
	filename = "ntmonitor"
	filedesc = "NTNet Diagnostics and Monitoring"
	program_icon_state = "comm_monitor"
	program_key_state = "generic_key"
	program_menu_icon = "wrench"
	extended_desc = "This program monitors the local NTNet network, provides access to logging systems, and allows for configuration changes"
	size = 12
	requires_ntnet = TRUE
	required_access = access_network_admin
	network_destination = "NTNet Statistics & Configuration" // This triggers logging when the program is opened and closed
	available_on_ntnet = TRUE
	nanomodule_path = /datum/nano_module/program/computer_ntnetmonitor
	category = PROG_ADMIN

/datum/nano_module/program/computer_ntnetmonitor
	name = "NTNet Diagnostics and Monitoring"
	available_to_ai = TRUE

/datum/nano_module/program/computer_ntnetmonitor/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/computer_ntnetmonitor/Topic(href, href_list, state)
	var/mob/user = usr
	if(..())
		return TOPIC_HANDLED

	if(!user.skill_check(SKILL_COMPUTER, SKILL_BASIC))
		return TOPIC_HANDLED

	if(href_list["resetIDS"])
		if(ntnet_global)
			ntnet_global.resetIDS()
		return TOPIC_HANDLED
	if(href_list["toggleIDS"])
		if(ntnet_global)
			ntnet_global.toggleIDS()
		return TOPIC_HANDLED
	if(href_list["toggleWireless"])
		if(!ntnet_global)
			return TOPIC_HANDLED

		// NTNet is disabled. Enabling can be done without user prompt
		if(ntnet_global.setting_disabled)
			ntnet_global.setting_disabled = FALSE
			return TOPIC_HANDLED

		// NTNet is enabled and user is about to shut it down. Let's ask them if they really want to do it, as wirelessly connected computers won't connect without NTNet being enabled (which may prevent people from turning it back on)
		if(!user)
			return TOPIC_HANDLED
		var/response = alert(user, "Really disable NTNet wireless? If your computer is connected wirelessly you won't be able to turn it back on! This will affect all connected wireless devices.", "NTNet shutdown", "Yes", "No")
		if(response == "Yes")
			ntnet_global.setting_disabled = TRUE
		return TOPIC_HANDLED
	if(href_list["purgelogs"])
		if(ntnet_global)
			ntnet_global.purge_logs()
		return TOPIC_HANDLED
	if(href_list["updatemaxlogs"])
		var/logcount = text2num(input(user,"Enter amount of logs to keep in memory ([MIN_NTNET_LOGS]-[MAX_NTNET_LOGS]):"))
		if(ntnet_global)
			ntnet_global.update_max_log_count(logcount)
		return TOPIC_HANDLED
	if(href_list["toggle_function"])
		if(!ntnet_global)
			return TOPIC_HANDLED
		ntnet_global.toggle_function(href_list["toggle_function"])
		return TOPIC_HANDLED
	if(href_list["ban_nid"])
		if(!ntnet_global)
			return TOPIC_HANDLED
		var/nid = input(user,"Enter NID of device which you want to block from the network:", "Enter NID") as null|num
		if(nid && CanUseTopic(user, state))
			ntnet_global.banned_nids |= nid
		return TOPIC_HANDLED
	if(href_list["unban_nid"])
		if(!ntnet_global)
			return TOPIC_HANDLED
		var/nid = input(user,"Enter NID of device which you want to unblock from the network:", "Enter NID") as null|num
		if(nid && CanUseTopic(user, state))
			ntnet_global.banned_nids -= nid
		return TOPIC_HANDLED

/datum/nano_module/program/computer_ntnetmonitor/tgui_host(mob/user)
	return nano_host()

/datum/nano_module/program/computer_ntnetmonitor/tgui_state(mob/user)
	return GLOB.tgui_default_state

/datum/nano_module/program/computer_ntnetmonitor/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client || !ntnet_global)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosNtnetMonitor", "NTNet Diagnostics and Monitoring Tool")
		ui.open()

/datum/nano_module/program/computer_ntnetmonitor/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	data["terminal"] = !!program

	if(!ntnet_global)
		data["ntnet_unavailable"] = TRUE
		return data

	if(!user.skill_check(SKILL_COMPUTER, SKILL_BASIC))
		var/datum/extension/fake_data/fake_data = get_or_create_extension(src, /datum/extension/fake_data, 20)
		data["skill_fail"] = fake_data.update_and_return_data()
		return data

	data["ntnet_unavailable"] = FALSE
	data["skill_fail"] = null
	data["ntnetstatus"] = !!ntnet_global.check_function()
	data["ntnetrelays"] = length(ntnet_global.relays)
	data["idsstatus"] = !!ntnet_global.intrusion_detection_enabled
	data["idsalarm"] = !!ntnet_global.intrusion_detection_alarm

	data["config_softwaredownload"] = !!ntnet_global.setting_softwaredownload
	data["config_peertopeer"] = !!ntnet_global.setting_peertopeer
	data["config_communication"] = !!ntnet_global.setting_communication
	data["config_systemcontrol"] = !!ntnet_global.setting_systemcontrol

	data["ntnetlogs"] = islist(ntnet_global.logs) ? ntnet_global.logs.Copy() : list()
	data["ntnetmaxlogs"] = ntnet_global.setting_maxlogcount
	data["min_logs"] = MIN_NTNET_LOGS
	data["max_logs"] = MAX_NTNET_LOGS
	data["banned_nids"] = islist(ntnet_global.banned_nids) ? ntnet_global.banned_nids.Copy() : list()
	return data

/datum/nano_module/program/computer_ntnetmonitor/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/mob/user = ui.user
	if(!user || !user.skill_check(SKILL_COMPUTER, SKILL_BASIC))
		return FALSE

	if(!ntnet_global)
		return FALSE

	switch(action)
		if("resetIDS")
			ntnet_global.resetIDS()
			return TRUE

		if("toggleIDS")
			ntnet_global.toggleIDS()
			return TRUE

		if("toggleWireless")
			if(ntnet_global.setting_disabled)
				ntnet_global.setting_disabled = FALSE
				return TRUE
			var/response = tgui_alert(user, "Really disable NTNet wireless? If your computer is connected wirelessly you won't be able to turn it back on! This will affect all connected wireless devices.", "NTNet shutdown", list("Yes", "No"))
			if(response == "Yes" && !QDELETED(src) && !QDELETED(ui) && ntnet_global && tgui_status(user, state) == STATUS_INTERACTIVE)
				ntnet_global.setting_disabled = TRUE
				return TRUE
			return FALSE

		if("purgelogs")
			ntnet_global.purge_logs()
			return TRUE

		if("updatemaxlogs")
			var/logcount = isnum(params["value"]) ? params["value"] : text2num(params["value"])
			if(isnull(logcount))
				logcount = tgui_input_number(user, "Enter amount of logs to keep in memory ([MIN_NTNET_LOGS]-[MAX_NTNET_LOGS]):", "Log Limit", ntnet_global.setting_maxlogcount, MAX_NTNET_LOGS, MIN_NTNET_LOGS)
				if(isnull(logcount) || QDELETED(src) || QDELETED(ui) || !ntnet_global || tgui_status(user, state) != STATUS_INTERACTIVE)
					return FALSE
			ntnet_global.update_max_log_count(clamp(round(logcount), MIN_NTNET_LOGS, MAX_NTNET_LOGS))
			return TRUE

		if("toggle_function")
			var/func_id = isnum(params["function"]) ? params["function"] : text2num(params["function"])
			if(!(func_id in list(NTNET_SOFTWAREDOWNLOAD, NTNET_PEERTOPEER, NTNET_COMMUNICATION, NTNET_SYSTEMCONTROL)))
				return FALSE
			ntnet_global.toggle_function("[func_id]")
			return TRUE

		if("ban_nid")
			var/nid = isnum(params["nid"]) ? params["nid"] : text2num(params["nid"])
			if(isnull(nid))
				nid = tgui_input_number(user, "Enter NID of device which you want to block from the network:", "Enter NID", 1, 999999999, 1)
				if(isnull(nid) || QDELETED(src) || QDELETED(ui) || !ntnet_global || tgui_status(user, state) != STATUS_INTERACTIVE)
					return FALSE
			if(nid <= 0)
				return FALSE
			ntnet_global.banned_nids |= round(nid)
			return TRUE

		if("unban_nid")
			var/nid = isnum(params["nid"]) ? params["nid"] : text2num(params["nid"])
			if(isnull(nid))
				nid = tgui_input_number(user, "Enter NID of device which you want to unblock from the network:", "Enter NID", 1, 999999999, 1)
				if(isnull(nid) || QDELETED(src) || QDELETED(ui) || !ntnet_global || tgui_status(user, state) != STATUS_INTERACTIVE)
					return FALSE
			if(nid <= 0)
				return FALSE
			ntnet_global.banned_nids -= round(nid)
			return TRUE

	return FALSE
