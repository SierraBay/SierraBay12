/datum/computer_file/program/merchant
	filename = "mlist"
	filedesc = "Merchant's List"
	extended_desc = "Allows communication and trade between passing vessels, even while jumping."
	program_icon_state = "comm"
	program_menu_icon = "cart"
	nanomodule_path = /datum/nano_module/program/merchant
	size = 12
	usage_flags = PROGRAM_CONSOLE
	required_access = access_merchant
	var/obj/machinery/merchant_pad/pad = null
	var/current_merchant = 0
	var/show_trades = FALSE
	var/hailed_merchant = FALSE
	var/last_comms = null
	var/temp = null
	/// Stores the money deposited into the merchant program
	var/bank = 0

/datum/nano_module/program/merchant
	name = "Merchant's List"

/datum/computer_file/program/merchant/proc/get_merchant(index)
	if (!index)
		return
	var/count = length(GLOB.trader_types)
	if (!count)
		return
	var/trader_type = GLOB.trader_types[clamp(index, 1, count)]
	return GLOB.traders[trader_type]

// [SIERRA-EDIT] - Replace NanoUI backend with TGUI backend
/datum/nano_module/program/merchant/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/merchant/tgui_state(mob/user)
	return GLOB.tgui_default_state

/datum/nano_module/program/merchant/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "MerchantList", "Merchant List")
		ui.open()

/datum/nano_module/program/merchant/tgui_static_data(mob/user)
	return list(
		"currency" = GLOB.using_map.local_currency_name,
	)

/datum/nano_module/program/merchant/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/show_trade = FALSE
	var/hailed = FALSE
	var/datum/trader/T
	if(program)
		var/datum/computer_file/program/merchant/P = program
		data["temp"] = P.temp ? html_decode(strip_html_properly(P.temp)) : null
		data["last_comms"] = P.last_comms ? html_decode(strip_html_properly(P.last_comms)) : null
		data["pad"] = !!P.pad
		data["bank"] = P.bank
		show_trade = P.show_trades
		hailed = P.hailed_merchant
		T = P.get_merchant(P.current_merchant)
	data["mode"] = !!T
	if(T)
		data["traderName"] = T.name ? html_decode(T.name) : ""
		data["origin"] = T.origin ? html_decode(T.origin) : ""
		data["hailed"] = !!hailed
		if(show_trade)
			var/list/trades = list()
			if(length(T.trading_items))
				for(var/i in 1 to length(T.trading_items))
					var/raw_trade = T.print_trading_items(i)
					trades += raw_trade ? html_decode(strip_html_properly(raw_trade)) : ""
			data["trades"] = trades
	return data
// [/SIERRA-EDIT]

/datum/computer_file/program/merchant/proc/connect_pad()
	for(var/obj/machinery/merchant_pad/P in orange(1,get_turf(computer)))
		pad = P
		return

/datum/computer_file/program/merchant/proc/test_fire()
	if(pad && pad.get_target())
		return TRUE
	return FALSE

/datum/computer_file/program/merchant/proc/get_response(datum/trade_response/tr)
	last_comms = tr.text
	bank += tr.money_delta
	return tr.success

/datum/computer_file/program/merchant/proc/offer_money(datum/trader/T, num, skill)
	var/quantity = 1
	if(pad)
		get_response(T.offer_money_for_bulk(quantity, num, bank, get_turf(pad), skill))
	else
		last_comms = "PAD NOT CONNECTED"

/datum/computer_file/program/merchant/proc/offer_bulk(datum/trader/T, num, skill)
	var/quantity = input("How many do you wish to buy? (1-30)") as num | null //limiting to max 30 per purchase to reduce flooding of the server with spawned items.
	if(!isnum(quantity))
		last_comms = "ERROR #417 - NUMBER EXPECTED"
		return
	if(quantity < 1 || quantity > 30)
		last_comms = "ERROR #415 - BLUESPACE ALIGNMENT TERMINATED DUE TO UNEXPECTED VALUE."
		return
	if(pad)
		get_response(T.offer_money_for_bulk(quantity, num, bank, get_turf(pad), skill))
	else
		last_comms = "PAD NOT CONNECTED"

/datum/computer_file/program/merchant/proc/bribe(datum/trader/T, amt)
	if(bank < amt)
		last_comms = "ERROR: NOT ENOUGH FUNDS."
		return
	get_response(T.bribe_to_stay_longer(amt))

/datum/computer_file/program/merchant/proc/offer_item(datum/trader/T, num, skill)
	var/quantity = 1
	if(pad)
		var/list/targets = pad.get_targets()
		for(var/target in targets)
			if(!computer.emagged() && istype(target,/mob/living/carbon/human))
				last_comms = "SAFETY LOCK ENABLED: SENTIENT MATTER UNTRANSMITTABLE"
				return
		get_response(T.offer_items_for_bulk(quantity, targets, num, get_turf(pad), skill))
	else
		last_comms = "PAD NOT CONNECTED"

/datum/computer_file/program/merchant/proc/offer_item_bulk(datum/trader/T, num, skill)
	var/quantity = input("How many do you wish to buy? (1-30)") as num //limiting to max 30 per purchase to reduce flooding of the server with spawned items
	if(!isnum(quantity))
		last_comms = "ERROR #417 - NUMBER EXPECTED"
		return
	if(quantity < 1 || quantity > 30)
		last_comms = "ERROR #415 - TELEPAD OVERFLOW OVERRIDE ACTIVATED"
		return
	if(pad)
		var/list/targets = pad.get_targets()
		for(var/target in targets)
			if(!computer.emagged() && istype(target,/mob/living/carbon/human))
				last_comms = "SAFETY LOCK ENABLED: SENTIENT MATTER UNTRANSMITTABLE"
				return
		get_response(T.offer_items_for_bulk(quantity, targets, num, get_turf(pad), skill))
	else
		last_comms = "PAD NOT CONNECTED"

/datum/computer_file/program/merchant/proc/sell_items(datum/trader/T, skill)
	if(pad)
		var/list/targets = pad.get_targets()
		get_response(T.sell_items(targets, skill))
	else
		last_comms = "PAD NOT CONNECTED"

/datum/computer_file/program/merchant/proc/transfer_to_bank()
	if(pad)
		var/list/targets = pad.get_targets()
		for(var/target in targets)
			if(istype(target, /obj/item/spacecash))
				var/obj/item/spacecash/cash = target
				bank += cash.worth
				qdel(target)
		last_comms = "ALL MONEY DETECTED ON PAD TRANSFERED"
		return
	last_comms = "PAD NOT CONNECTED"

/datum/computer_file/program/merchant/proc/get_money()
	if(!pad)
		last_comms = "PAD NOT CONNECTED. CANNOT TRANSFER"
		return
	var/turf/T = get_turf(pad)
	var/obj/item/spacecash/bundle/B = new(T)
	B.worth = bank
	bank = 0
	B.update_icon()

// [SIERRA-EDIT] - Add TGUI action handler for merchant program
/datum/nano_module/program/merchant/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/datum/computer_file/program/merchant/P = program
	if(!istype(P))
		return FALSE

	var/mob/user = ui.user
	switch(action)
		if("PRG_connect_pad")
			P.connect_pad()
			return TRUE
		if("PRG_continue")
			P.temp = null
			return TRUE
		if("PRG_transfer_to_bank")
			P.transfer_to_bank()
			return TRUE
		if("PRG_get_money")
			P.get_money()
			return TRUE
		if("PRG_main_menu")
			P.current_merchant = 0
			return TRUE
		if("PRG_merchant_list")
			if(!length(GLOB.trader_types))
				P.temp = "Cannot find any traders within broadcasting range."
			else
				P.current_merchant = 1
				P.hailed_merchant = FALSE
				P.last_comms = null
			return TRUE
		if("PRG_test_fire")
			P.temp = P.test_fire() ? "Test Fire Successful" : "Test Fire Unsuccessful"
			return TRUE
		if("PRG_scroll")
			if(!length(GLOB.trader_types))
				return FALSE
			var/scrolled = 0
			if(params["dir"] == "right")
				scrolled = 1
			else if(params["dir"] == "left")
				scrolled = -1
			else
				return FALSE
			var/new_merchant = clamp(P.current_merchant + scrolled, 1, length(GLOB.trader_types))
			if(new_merchant != P.current_merchant)
				P.hailed_merchant = FALSE
				P.last_comms = null
			P.current_merchant = new_merchant
			return TRUE

	if(!P.current_merchant)
		return FALSE
	var/datum/trader/T = P.get_merchant(P.current_merchant)
	if(!T)
		return FALSE

	if(!P.hailed_merchant)
		if(action == "PRG_hail")
			P.hailed_merchant = P.get_response(T.hail(user))
			P.show_trades = FALSE
			return TRUE
		return FALSE

	switch(action)
		if("PRG_show_trades")
			P.show_trades = !P.show_trades
			return TRUE
		if("PRG_insult")
			P.get_response(T.insult())
			return TRUE
		if("PRG_compliment")
			P.get_response(T.compliment())
			return TRUE
		if("PRG_what_do_you_want")
			P.get_response(T.what_do_you_want())
			return TRUE
		if("PRG_sell_items")
			P.sell_items(T, user.get_skill_value(SKILL_FINANCE))
			return TRUE
		if("PRG_bribe")
			var/amt = params["amount"]
			if(!isnum(amt) || !(amt in list(100, 500, 1000)))
				return FALSE
			P.bribe(T, amt)
			return TRUE
		if("PRG_offer_item", "PRG_offer_item_for_bulk", "PRG_how_much_do_you_want", "PRG_offer_money_for_item", "PRG_offer_money_for_bulk")
			var/idx = params["index"]
			if(!isnum(idx) || idx < 0 || idx >= length(T.trading_items))
				return FALSE
			var/trade_num = round(idx) + 1
			var/skill = user.get_skill_value(SKILL_FINANCE)
			switch(action)
				if("PRG_offer_item")
					P.offer_item(T, trade_num, skill)
				if("PRG_offer_item_for_bulk")
					var/qty = tgui_input_number(user, "How many do you wish to buy? (1-30)", "Bulk Trade", 1, 30, 1)
					if(isnum(qty) && tgui_status(user, state) == STATUS_INTERACTIVE && P.pad)
						var/list/targets = P.pad.get_targets()
						for(var/target in targets)
							if(!P.computer.emagged() && istype(target, /mob/living/carbon/human))
								P.last_comms = "SAFETY LOCK ENABLED: SENTIENT MATTER UNTRANSMITTABLE"
								return TRUE
						P.get_response(T.offer_items_for_bulk(clamp(round(qty), 1, 30), targets, trade_num, get_turf(P.pad), skill))
					else if(!P.pad)
						P.last_comms = "PAD NOT CONNECTED"
				if("PRG_how_much_do_you_want")
					P.get_response(T.how_much_do_you_want(trade_num, skill))
				if("PRG_offer_money_for_item")
					P.offer_money(T, trade_num, skill)
				if("PRG_offer_money_for_bulk")
					var/qty = tgui_input_number(user, "How many do you wish to buy? (1-30)", "Bulk Buy", 1, 30, 1)
					if(isnum(qty) && tgui_status(user, state) == STATUS_INTERACTIVE && P.pad)
						P.get_response(T.offer_money_for_bulk(clamp(round(qty), 1, 30), trade_num, P.bank, get_turf(P.pad), skill))
					else if(!P.pad)
						P.last_comms = "PAD NOT CONNECTED"
			return TRUE
	return FALSE
// [/SIERRA-EDIT]

/datum/computer_file/program/merchant/Topic(href, href_list)
	if(..())
		return TOPIC_HANDLED
	var/mob/user = usr
	if(href_list["PRG_connect_pad"])
		. = TOPIC_HANDLED
		connect_pad()
	if(href_list["PRG_continue"])
		. = TOPIC_HANDLED
		temp = null
	if(href_list["PRG_transfer_to_bank"])
		. = TOPIC_HANDLED
		transfer_to_bank()
	if(href_list["PRG_get_money"])
		. = TOPIC_HANDLED
		get_money()
	if(href_list["PRG_main_menu"])
		. = TOPIC_HANDLED
		current_merchant = 0
	if(href_list["PRG_merchant_list"])
		if (!length(GLOB.trader_types))
			. = TOPIC_NOACTION
			temp = "Cannot find any traders within broadcasting range."
		else
			. = TOPIC_HANDLED
			current_merchant = 1
			hailed_merchant = FALSE
			last_comms = null
	if(href_list["PRG_test_fire"])
		. = TOPIC_HANDLED
		if(test_fire())
			temp = "Test Fire Successful"
		else
			temp = "Test Fire Unsuccessful"
	if(href_list["PRG_scroll"])
		. = TOPIC_HANDLED
		var/scrolled = 0
		switch(href_list["PRG_scroll"])
			if("right")
				scrolled = 1
			if("left")
				scrolled = -1
		var/new_merchant  = clamp(current_merchant + scrolled, 1, length(GLOB.trader_types))
		if(new_merchant != current_merchant)
			hailed_merchant = FALSE
			last_comms = null
		current_merchant = new_merchant
	if(current_merchant)
		var/datum/trader/T = get_merchant(current_merchant)
		if(!hailed_merchant)
			if(href_list["PRG_hail"])
				. = TOPIC_HANDLED
				hailed_merchant = get_response(T.hail(user))
				show_trades = FALSE
			. = TOPIC_HANDLED
		else
			if(href_list["PRG_show_trades"])
				. = TOPIC_HANDLED
				show_trades = !show_trades
			if(href_list["PRG_insult"])
				. = TOPIC_HANDLED
				get_response(T.insult())
			if(href_list["PRG_compliment"])
				. = TOPIC_HANDLED
				get_response(T.compliment())
			if(href_list["PRG_offer_item"])
				. = TOPIC_HANDLED
				offer_item(T,text2num(href_list["PRG_offer_item"]) + 1, user.get_skill_value(SKILL_FINANCE))
			if(href_list["PRG_offer_item_for_bulk"])
				. = TOPIC_HANDLED
				offer_item_bulk(T,text2num(href_list["PRG_offer_item_for_bulk"]) + 1, user.get_skill_value(SKILL_FINANCE))
			if(href_list["PRG_how_much_do_you_want"])
				. = TOPIC_HANDLED
				get_response(T.how_much_do_you_want(text2num(href_list["PRG_how_much_do_you_want"]) + 1, user.get_skill_value(SKILL_FINANCE)))
			if(href_list["PRG_offer_money_for_item"])
				. = TOPIC_HANDLED
				offer_money(T, text2num(href_list["PRG_offer_money_for_item"])+1, user.get_skill_value(SKILL_FINANCE))
			if(href_list["PRG_offer_money_for_bulk"])
				. = TOPIC_HANDLED
				offer_bulk(T, text2num(href_list["PRG_offer_money_for_bulk"])+1, user.get_skill_value(SKILL_FINANCE))
			if(href_list["PRG_what_do_you_want"])
				. = TOPIC_HANDLED
				get_response(T.what_do_you_want())
			if(href_list["PRG_sell_items"])
				. = TOPIC_HANDLED
				sell_items(T, user.get_skill_value(SKILL_FINANCE))
			if(href_list["PRG_bribe"])
				. = TOPIC_HANDLED
				bribe(T, text2num(href_list["PRG_bribe"]))
