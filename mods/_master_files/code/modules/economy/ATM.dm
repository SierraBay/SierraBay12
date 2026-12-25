/obj/machinery/atm/interface_interact(mob/user)
	interact(user)
	return TRUE

/obj/machinery/atm/interact(mob/user)
	if(issilicon(user))
		to_chat(user, "[icon2html(src, user)] [SPAN_WARNING("Artificial unit recognized. Artificial units do not currently receive monetary compensation, as per system banking regulation #1005.")]")
		return
	tgui_interact(user)

/obj/machinery/atm/tgui_status(mob/user, datum/tgui_state/state)
	if(issilicon(user))
		return STATUS_CLOSE
	return ..()

/obj/machinery/atm/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "Atm", machine_id || name)
		ui.open()

/obj/machinery/atm/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	data["machine_id"] = machine_id
	data["emagged"] = !!emagged
	data["held_card"] = held_card ? held_card.name : null
	data["ticks_left_locked_down"] = ticks_left_locked_down
	data["account_security_level"] = account_security_level
	data["currency"] = GLOB.using_map.local_currency_name_short

	if(authenticated_account)
		data["authenticated"] = TRUE
		data["owner_name"] = authenticated_account.owner_name
		data["account_number"] = authenticated_account.account_number
		data["money"] = authenticated_account.money
		data["suspended"] = !!authenticated_account.suspended
		data["security_level"] = authenticated_account.security_level

		var/list/logs = list()
		for(var/datum/transaction/T in authenticated_account.transaction_log)
			logs += list(list(
				"date" = T.date,
				"time" = T.time,
				"target" = T.get_target_name(),
				"purpose" = T.purpose,
				"amount" = T.amount,
				"source" = T.get_source_name(),
			))
		data["transaction_log"] = logs
	else
		data["authenticated"] = FALSE

	return data

/obj/machinery/atm/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("insert_card")
			if(!held_card)
				if(emagged > 0)
					to_chat(usr, "[icon2html(src, usr)] [SPAN_WARNING("The ATM card reader rejected your ID because this machine has been sabotaged!")]")
				else
					var/obj/item/I = usr.get_active_hand()
					if(istype(I, /obj/item/card/id))
						if(!usr.unEquip(I, src))
							return FALSE
						held_card = I
			else
				release_held_id(usr)
			return TRUE

		if("attempt_auth")
			if(emagged > 0 || ticks_left_locked_down > 0)
				return FALSE
			var/obj/item/card/id/login_card = held_card ? held_card : scan_user(usr)
			var/tried_account_num = text2num(params["account_num"])
			if(!tried_account_num && login_card && (account_security_level != 2))
				tried_account_num = login_card.associated_account_number
			var/tried_pin = text2num(params["account_pin"])

			if(tried_account_num)
				var/datum/money_account/D = get_account(tried_account_num)
				if(D)
					account_security_level = D.security_level

			authenticated_account = attempt_account_access(tried_account_num, tried_pin, held_card && login_card?.associated_account_number == tried_account_num ? 2 : 1)
			if(!authenticated_account)
				number_incorrect_tries++
				if(previous_account_number == tried_account_num && tried_pin)
					if(number_incorrect_tries >= max_pin_attempts)
						ticks_left_locked_down = 30
						playsound(src, 'sound/machines/buzz-two.ogg', 50, 1)
						var/datum/money_account/failed_account = get_account(tried_account_num)
						if(failed_account)
							failed_account.log_msg("Unauthorized login attempt", machine_id)
					else
						to_chat(usr, "[icon2html(src, usr)] [SPAN_WARNING("Incorrect pin/account combination entered, [max_pin_attempts - number_incorrect_tries] attempts remaining.")]")
						previous_account_number = tried_account_num
						playsound(src, 'sound/machines/buzz-sigh.ogg', 50, 1)
				else
					to_chat(usr, "[icon2html(src, usr)] [SPAN_WARNING("Unable to log in to account, additional information may be required.")]")
					number_incorrect_tries = 0
			else
				playsound(src, 'sound/machines/twobeep.ogg', 50, 1)
				ticks_left_timeout = 120
				authenticated_account.log_msg("Remote terminal access", machine_id)
				to_chat(usr, "[icon2html(src, usr)] [SPAN_INFO("Access granted. Welcome user '[authenticated_account.owner_name].'")]")
			previous_account_number = tried_account_num
			return TRUE

		if("logout")
			authenticated_account = null
			account_security_level = 0
			return TRUE

	if(!authenticated_account || authenticated_account.suspended)
		return FALSE

	switch(action)
		if("withdrawal", "e_withdrawal")
			var/amount = round(max(text2num(params["amount"]), 0), 0.01)
			if(amount <= 0)
				to_chat(usr, "[icon2html(src, usr)][SPAN_WARNING("That is not a valid amount.")]")
				return FALSE
			if(amount > authenticated_account.money)
				to_chat(usr, "[icon2html(src, usr)][SPAN_WARNING("You don't have enough funds to do that!")]")
				return FALSE
			authenticated_account.withdraw(amount, "Credit withdrawal", machine_id)
			playsound(src, 'sound/machines/chime.ogg', 50, 1)
			if(action == "e_withdrawal")
				spawn_ewallet(amount, loc, usr)
			else
				spawn_money(amount, loc, usr)
			return TRUE

		if("transfer")
			var/transfer_amount = round(text2num(params["amount"]), 0.01)
			if(transfer_amount <= 0)
				to_chat(usr, "[icon2html(src, usr)][SPAN_WARNING("That is not a valid amount.")]")
				return FALSE
			if(transfer_amount > authenticated_account.money)
				to_chat(usr, "[icon2html(src, usr)][SPAN_WARNING("You don't have enough funds to do that!")]")
				return FALSE
			var/target_account_number = text2num(params["target_acc_number"])
			var/transfer_purpose = sanitize(params["purpose"]) || "Funds transfer"
			var/datum/money_account/target_account = get_account(target_account_number)
			if(target_account && authenticated_account.transfer(target_account, transfer_amount, transfer_purpose))
				to_chat(usr, "[icon2html(src, usr)][SPAN_INFO("Funds transfer successful.")]")
			else
				to_chat(usr, "[icon2html(src, usr)][SPAN_WARNING("Funds transfer failed.")]")
			return TRUE

		if("change_security_level")
			var/new_sec_level = clamp(text2num(params["new_security_level"]), 0, 2)
			authenticated_account.security_level = new_sec_level
			return TRUE

		if("balance_statement")
			var/obj/item/paper/R = new(loc)
			R.SetName("Account balance: [authenticated_account.owner_name]")
			R.info = "<b>Automated Teller Account Statement</b><br><br>"
			R.info += "<i>Account holder:</i> [authenticated_account.owner_name]<br>"
			R.info += "<i>Account number:</i> [authenticated_account.account_number]<br>"
			R.info += "<i>Balance:</i> [GLOB.using_map.local_currency_name_short][authenticated_account.money]<br>"
			R.info += "<i>Date and time:</i> [stationtime2text()], [stationdate2text()]<br><br>"
			R.info += "<i>Service terminal ID:</i> [machine_id]<br>"
			var/image/stampoverlay = image('icons/obj/bureaucracy.dmi')
			stampoverlay.icon_state = "paper_stamp-boss"
			if(!R.stamped)
				R.stamped = new
			R.stamped += /obj/item/stamp
			R.AddOverlays(stampoverlay)
			R.stamps += "<HR><i>This paper has been stamped by the Automatic Teller Machine.</i>"
			playsound(loc, prob(50) ? 'sound/items/polaroid1.ogg' : 'sound/items/polaroid2.ogg', 50, 1)
			return TRUE

		if("print_transaction")
			var/obj/item/paper/R = new(loc)
			R.SetName("Transaction logs: [authenticated_account.owner_name]")
			R.info = "<b>Transaction logs</b><br>"
			R.info += "<i>Account holder:</i> [authenticated_account.owner_name]<br>"
			R.info += "<i>Account number:</i> [authenticated_account.account_number]<br>"
			R.info += "<i>Date and time:</i> [stationtime2text()], [stationdate2text()]<br><br>"
			R.info += "<i>Service terminal ID:</i> [machine_id]<br>"
			R.info += "<table border=1 style='width:100%'>"
			R.info += "<tr><td><b>Date</b></td><td><b>Time</b></td><td><b>Target</b></td><td><b>Purpose</b></td><td><b>Value</b></td><td><b>Source terminal ID</b></td></tr>"
			for(var/datum/transaction/T in authenticated_account.transaction_log)
				R.info += "<tr><td>[T.date]</td><td>[T.time]</td><td>[T.get_target_name()]</td><td>[T.purpose]</td><td>[GLOB.using_map.local_currency_name_short][T.amount]</td><td>[T.get_source_name()]</td></tr>"
			R.info += "</table>"
			var/image/stampoverlay = image('icons/obj/bureaucracy.dmi')
			stampoverlay.icon_state = "paper_stamp-boss"
			if(!R.stamped)
				R.stamped = new
			R.stamped += /obj/item/stamp
			R.AddOverlays(stampoverlay)
			R.stamps += "<HR><i>This paper has been stamped by the Automatic Teller Machine.</i>"
			playsound(loc, prob(50) ? 'sound/items/polaroid1.ogg' : 'sound/items/polaroid2.ogg', 50, 1)
			return TRUE
