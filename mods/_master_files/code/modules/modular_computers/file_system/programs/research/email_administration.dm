/datum/nano_module/program/email_administration
	var/notice = ""
	var/notice_is_error = FALSE

/datum/nano_module/program/email_administration/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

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
