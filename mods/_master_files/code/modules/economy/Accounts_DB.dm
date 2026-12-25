/obj/machinery/computer/account_database/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/computer/account_database/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/computer/account_database/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "AccountsDatabase", capitalize(machine_name || name))
		ui.open()

/obj/machinery/computer/account_database/proc/tgui_has_terminal_access()
	return !!has_access(needed_access, held_card?.GetAccess())

/obj/machinery/computer/account_database/proc/tgui_build_transactions()
	var/list/trx = list()
	if(!detailed_account_view)
		return trx
	for(var/datum/transaction/T as anything in detailed_account_view.transaction_log)
		trx += list(list(
			"date" = T.date,
			"time" = T.time,
			"target_name" = html_decode(T.get_target_name()),
			"purpose" = html_decode(T.purpose),
			"amount" = T.amount,
			"source_terminal" = html_decode(T.get_source_name()),
		))
	return trx

/obj/machinery/computer/account_database/proc/tgui_build_accounts()
	var/list/accounts = list()
	for(var/i in 1 to length(all_money_accounts))
		var/datum/money_account/D = all_money_accounts[i]
		accounts += list(list(
			"account_number" = D.account_number,
			"owner_name" = html_decode(D.owner_name),
			"money" = D.money,
			"suspended" = !!D.suspended,
			"account_index" = i,
		))
	return accounts

/obj/machinery/computer/account_database/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/has_term_access = tgui_has_terminal_access()
	var/list/data = list(
		"id_inserted" = !!held_card,
		"id_card" = held_card ? "[held_card.registered_name], [held_card.assignment]" : "Insert ID Card",
		"access_level" = has_term_access,
		"machine_id" = machine_id,
		"creating_new_account" = !!creating_new_account,
		"detailed_account_view" = !!detailed_account_view,
		"station_account_number" = station_account ? station_account.account_number : 0,
		"station_account_money" = station_account ? station_account.money : 0,
		"fund_cap" = fund_cap,
		"currency" = GLOB.using_map.local_currency_name_short || "$",
		"accounts" = has_term_access ? tgui_build_accounts() : list(),
		"transactions" = list(),
	)
	if(has_term_access && detailed_account_view)
		data["account_number"] = detailed_account_view.account_number
		data["owner_name"] = html_decode(detailed_account_view.owner_name)
		data["money"] = detailed_account_view.money
		data["suspended"] = !!detailed_account_view.suspended
		data["transactions"] = tgui_build_transactions()
	return data

/obj/machinery/computer/account_database/proc/tgui_handle_card(mob/user)
	if(held_card)
		held_card.dropInto(loc)
		if(ishuman(user) && !user.get_active_hand())
			user.put_in_hands(held_card)
		held_card = null
		return TRUE
	var/obj/item/I = user.get_active_hand()
	if(istype(I, /obj/item/card/id))
		if(!user.unEquip(I, src))
			return FALSE
		held_card = I
		return TRUE
	return FALSE

/obj/machinery/computer/account_database/proc/tgui_create_account(list/params)
	if(!station_account)
		return FALSE
	var/raw_name = params["holder_name"]
	if(!istext(raw_name))
		return FALSE
	var/clean_name = sanitizeSafe(raw_name, MAX_NAME_LEN, encode = 0)
	if(!length(clean_name))
		return FALSE
	var/raw_funds = istext(params["starting_funds"]) ? text2num(params["starting_funds"]) : params["starting_funds"]
	var/starting_funds = isnum(raw_funds) ? max(round(raw_funds), 0) : 0
	starting_funds = clamp(starting_funds, 0, min(max(0, station_account.money), fund_cap))
	var/datum/money_account/new_account = create_account("[clean_name]'s Personal Account", clean_name, 0, ACCOUNT_TYPE_PERSONAL, src)
	if(new_account && starting_funds > 0)
		station_account.money -= starting_funds
		new_account.deposit(starting_funds, "New account activation", machine_id)
	creating_new_account = 0
	return TRUE

/obj/machinery/computer/account_database/proc/tgui_print_report()
	if(!held_card)
		return FALSE
	var/obj/item/paper/P = new(loc)
	var/currency = GLOB.using_map.local_currency_name_short || "$"
	var/text
	if(detailed_account_view)
		P.SetName("account #[detailed_account_view.account_number] details")
		text = "[accounting_letterhead("Account #[detailed_account_view.account_number] Details")]"
		text += "<u>Holder:</u> [detailed_account_view.owner_name]<br>"
		text += "<u>Balance:</u> [currency][detailed_account_view.money]<br>"
		text += "<u>Status:</u> [detailed_account_view.suspended ? "Suspended" : "Active"]<br>"
		text += "<u>Transactions:</u> ([length(detailed_account_view.transaction_log)])<br>"
		text += "<table><thead><tr><td>Timestamp</td><td>Target</td><td>Reason</td><td>Value</td><td>Terminal</td></tr></thead><tbody>"
		for(var/datum/transaction/T as anything in detailed_account_view.transaction_log)
			text += "<tr><td>[T.date] [T.time]</td><td>[T.get_target_name()]</td><td>[T.purpose]</td><td>[T.amount]</td><td>[T.get_source_name()]</td></tr>"
		text += "</tbody></table>"
	else
		P.SetName("financial account list")
		text = "[accounting_letterhead("Financial Account List")]"
		text += "<table><thead><tr><td>Account Number</td><td>Holder</td><td>Balance</td><td>Status</td></tr></thead><tbody>"
		for(var/datum/money_account/D as anything in all_money_accounts)
			text += "<tr><td>#[D.account_number]</td><td>[D.owner_name]</td><td>[currency][D.money]</td><td>[D.suspended ? "Suspended" : "Active"]</td></tr>"
		text += "</tbody></table>"
	P.info = text
	state("The terminal prints out a report.")
	return TRUE

/obj/machinery/computer/account_database/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/mob/user = ui.user
	if(action == "insert_card")
		return tgui_handle_card(user)
	if(!tgui_has_terminal_access())
		return FALSE
	switch(action)
		if("create_account")
			creating_new_account = 1
		if("toggle_suspension")
			if(!detailed_account_view)
				return FALSE
			detailed_account_view.suspended = !detailed_account_view.suspended
			callHook("change_account_status", list(detailed_account_view))
		if("finalise_create_account")
			return tgui_create_account(params)
		if("view_account_detail")
			var/raw_idx = istext(params["account_index"]) ? text2num(params["account_index"]) : params["account_index"]
			if(!isnum(raw_idx))
				return FALSE
			var/index = round(raw_idx)
			if(index < 1 || index > length(all_money_accounts))
				return FALSE
			detailed_account_view = all_money_accounts[index]
			creating_new_account = 0
		if("view_accounts_list")
			detailed_account_view = null
			creating_new_account = 0
		if("revoke_payroll")
			if(!detailed_account_view || !station_account || detailed_account_view == station_account)
				return FALSE
			var/funds = detailed_account_view.money
			detailed_account_view.transfer(station_account, funds, "Revocation of payroll")
			callHook("revoke_payroll", list(detailed_account_view))
		if("print")
			return tgui_print_report()
		else
			return FALSE
	add_fingerprint(user)
	return TRUE
