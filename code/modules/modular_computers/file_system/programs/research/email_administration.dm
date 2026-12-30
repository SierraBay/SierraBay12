/datum/computer_file/program/email_administration
	filename = "emailadmin"
	filedesc = "Email Administration Utility"
	extended_desc = "This program may be used to administrate NTNet's emailing service."
	program_icon_state = "comm_monitor"
	program_key_state = "generic_key"
	program_menu_icon = "mail-open"
	size = 12
	requires_ntnet = TRUE
	available_on_ntnet = TRUE
	nanomodule_path = /datum/nano_module/program/email_administration
	required_access = access_network_admin
	category = PROG_ADMIN

/datum/nano_module/program/email_administration
	name = "Email Administration"
	available_to_ai = TRUE
	var/datum/computer_file/data/email_account/current_account = null
	var/datum/computer_file/data/email_message/current_message = null
	var/error = ""

/datum/nano_module/program/email_administration/proc/get_ntos()
	var/datum/extension/interactive/ntos/os = get_extension(nano_host(), /datum/extension/interactive/ntos)
	if(!istype(os))
		error = "Error accessing system. Are you using a functional and NTOSv2-compliant device?"
		return
	return os

/datum/nano_module/program/email_administration/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)


/datum/nano_module/program/email_administration/Topic(href, href_list)
	if(..())
		return TOPIC_HANDLED

	var/mob/user = usr
	if(!istype(user))
		return TOPIC_HANDLED

	if(!user.skill_check(SKILL_COMPUTER, SKILL_BASIC))
		return TOPIC_HANDLED

	var/datum/extension/interactive/ntos/os = get_ntos()
	if(!os)
		return TOPIC_HANDLED

	// High security - can only be operated when the user has an ID with access on them.
	var/obj/item/card/id/I = user.GetIdCard()
	if(!istype(I) || !(access_network_admin in I.access))
		return TOPIC_HANDLED

	if(href_list["back"])
		if(error)
			error = ""
		else if(current_message)
			current_message = null
		else
			current_account = null
		return TOPIC_HANDLED

	if(href_list["ban"])
		if(!current_account)
			return TOPIC_HANDLED

		current_account.suspended = !current_account.suspended
		os.add_log("EMAIL LOG: SA-EDIT Account [current_account.login] has been [current_account.suspended ? "" : "un" ]suspended by SA [I.registered_name] ([I.assignment]).")
		error = "Account [current_account.login] has been [current_account.suspended ? "" : "un" ]suspended."
		return TOPIC_HANDLED

	if(href_list["changepass"])
		if(!current_account)
			return TOPIC_HANDLED

		var/newpass = sanitize(input(user,"Enter new password for account [current_account.login]", "Password"), 100)
		if(!newpass)
			return TOPIC_HANDLED
		current_account.password = newpass
		os.add_log("EMAIL LOG: SA-EDIT Password for account [current_account.login] has been changed by SA [I.registered_name] ([I.assignment]).")
		return TOPIC_HANDLED

	if(href_list["viewmail"])
		if(!current_account)
			return TOPIC_HANDLED

		for(var/datum/computer_file/data/email_message/received_message in (current_account.inbox | current_account.outbox| current_account.spam | current_account.deleted))
			if(received_message.uid == text2num(href_list["viewmail"]))
				current_message = received_message
				break
		return TOPIC_HANDLED

	if(href_list["viewaccount"])
		for(var/datum/computer_file/data/email_account/email_account in ntnet_global.email_accounts)
			if(email_account.uid == text2num(href_list["viewaccount"]))
				current_account = email_account
				break
		return TOPIC_HANDLED

	if(href_list["newaccount"])
		var/newdomain = sanitize(input(user,"Pick domain:", "Domain name") as null|anything in GLOB.using_map.usable_email_tlds)
		if(!newdomain)
			return TOPIC_HANDLED
		var/newlogin = sanitize(input(user,"Pick account name (@[newdomain]):", "Account name"), 100)
		if(!newlogin)
			return TOPIC_HANDLED

		var/complete_login = "[newlogin]@[newdomain]"
		if(ntnet_global.find_email_by_name(complete_login))
			error = "Error creating account: An account with same address already exists."
			return TOPIC_HANDLED

		var/datum/computer_file/data/email_account/new_account = new/datum/computer_file/data/email_account()
		new_account.login = complete_login
		new_account.password = GenerateKey()
		error = "Email [new_account.login] has been created, with generated password [new_account.password]"
		return TOPIC_HANDLED

/datum/nano_module/program/email_administration
	var/notice = ""
	var/notice_is_error = FALSE

/datum/nano_module/program/email_administration/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosEmailAdmin", name)
		ui.open()

/datum/nano_module/program/email_administration/tgui_static_data(mob/user)
	var/list/data = list()
	data["domains"] = islist(GLOB.using_map?.usable_email_tlds) ? GLOB.using_map.usable_email_tlds.Copy() : list()
	return data

/datum/nano_module/program/email_administration/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	data["terminal"] = !!program

	if(!user.skill_check(SKILL_COMPUTER, SKILL_BASIC))
		var/datum/extension/fake_data/fake_data = get_or_create_extension(src, /datum/extension/fake_data, 15)
		data["skill_fail"] = fake_data.update_and_return_data()
		return data

	var/obj/item/card/id/I = user.GetIdCard()
	data["skill_fail"] = null
	data["authorized"] = !!(istype(I) && (access_network_admin in I.access))
	data["error"] = length(error) ? error : null
	data["notice"] = length(notice) ? notice : null
	data["notice_is_error"] = !!notice_is_error

	if(length(error))
		return data

	if(istype(current_message))
		data["view"] = "message"
		data["current_account"] = istype(current_account) ? current_account.login : null
		data["msg_title"] = html_decode(current_message.title)
		data["msg_body"] = digitalPencode2html(current_message.stored_data)
		data["msg_timestamp"] = current_message.timestamp
		data["msg_source"] = current_message.source
		data["msg_recipient"] = current_message.recipient
		return data

	if(istype(current_account))
		data["view"] = "account"
		data["current_account"] = current_account.login
		data["cur_uid"] = current_account.uid
		data["cur_suspended"] = !!current_account.suspended
		var/list/all_messages = list()
		for(var/datum/computer_file/data/email_message/message as anything in (current_account.inbox | current_account.outbox | current_account.spam | current_account.deleted))
			all_messages += list(list(
				"title" = html_decode(message.title),
				"source" = message.source,
				"recipient" = message.recipient,
				"timestamp" = message.timestamp,
				"uid" = message.uid,
			))
		data["messages"] = all_messages
		return data

	data["view"] = "accounts"
	var/list/all_accounts = list()
	if(ntnet_global)
		for(var/datum/computer_file/data/email_account/account as anything in ntnet_global.email_accounts)
			if(!account.can_login)
				continue
			all_accounts += list(list(
				"login" = account.login,
				"uid" = account.uid,
				"suspended" = !!account.suspended,
			))
	data["accounts"] = all_accounts
	return data

/datum/nano_module/program/email_administration/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/mob/user = ui?.user
	if(!istype(user) || !user.skill_check(SKILL_COMPUTER, SKILL_BASIC))
		return FALSE

	if(action == "dismiss_notice")
		notice = ""
		notice_is_error = FALSE
		return TRUE

	var/datum/extension/interactive/ntos/os = get_ntos()
	if(!os)
		return TRUE

	var/obj/item/card/id/I = user.GetIdCard()
	if(!istype(I) || !(access_network_admin in I.access))
		return FALSE

	switch(action)
		if("back")
			notice = ""
			notice_is_error = FALSE
			if(length(error))
				error = ""
			else if(current_message)
				current_message = null
			else
				current_account = null
			return TRUE

		if("ban")
			if(!istype(current_account))
				return FALSE
			current_account.suspended = !current_account.suspended
			os.add_log("EMAIL LOG: SA-EDIT Account [current_account.login] has been [current_account.suspended ? "" : "un"]suspended by SA [I.registered_name] ([I.assignment]).")
			notice = "Account [current_account.login] has been [current_account.suspended ? "" : "un"]suspended."
			notice_is_error = FALSE
			return TRUE

		if("changepass")
			if(!istype(current_account))
				return FALSE
			var/raw_pass = params["password"]
			if(!istext(raw_pass))
				return FALSE
			var/newpass = sanitizeSafe(raw_pass, 100, encode = 0)
			if(!length(newpass))
				return FALSE
			current_account.password = newpass
			os.add_log("EMAIL LOG: SA-EDIT Password for account [current_account.login] has been changed by SA [I.registered_name] ([I.assignment]).")
			notice = "Password for [current_account.login] has been updated."
			notice_is_error = FALSE
			return TRUE

		if("viewmail")
			if(!istype(current_account))
				return FALSE
			var/target_uid = isnum(params["uid"]) ? params["uid"] : text2num(params["uid"])
			if(isnull(target_uid))
				return FALSE
			for(var/datum/computer_file/data/email_message/received_message as anything in (current_account.inbox | current_account.outbox | current_account.spam | current_account.deleted))
				if(received_message.uid == target_uid)
					current_message = received_message
					notice = ""
					notice_is_error = FALSE
					return TRUE
			return FALSE

		if("viewaccount")
			if(!ntnet_global)
				return FALSE
			var/target_uid = isnum(params["uid"]) ? params["uid"] : text2num(params["uid"])
			if(isnull(target_uid))
				return FALSE
			for(var/datum/computer_file/data/email_account/email_account as anything in ntnet_global.email_accounts)
				if(email_account.uid == target_uid)
					current_account = email_account
					current_message = null
					notice = ""
					notice_is_error = FALSE
					return TRUE
			return FALSE

		if("newaccount")
			if(!ntnet_global)
				return FALSE
			var/raw_domain = params["domain"]
			var/raw_login = params["login"]
			if(!istext(raw_domain) || !istext(raw_login))
				return FALSE
			if(!(raw_domain in GLOB.using_map?.usable_email_tlds))
				return FALSE
			var/newlogin = sanitizeSafe(raw_login, 100, encode = 0)
			if(!length(newlogin))
				return FALSE
			var/complete_login = "[newlogin]@[raw_domain]"
			if(ntnet_global.find_email_by_name(complete_login))
				notice = "Error creating account: An account with address [complete_login] already exists."
				notice_is_error = TRUE
				return TRUE
			var/datum/computer_file/data/email_account/new_account = new /datum/computer_file/data/email_account()
			new_account.login = complete_login
			new_account.password = GenerateKey()
			notice = "Email [new_account.login] has been created with generated password: [new_account.password]"
			notice_is_error = FALSE
			return TRUE

	return FALSE
