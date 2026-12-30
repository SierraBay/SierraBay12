#define SUPPLY_LIST_ID_CART 1
#define SUPPLY_LIST_ID_REQUEST 2
#define SUPPLY_LIST_ID_DONE 3
#define CARGO_POINT_TO_THALLER 15	// Если кому то когда то захочется поменять курс таллера, менять тут, и в mods\cargo\code\cargo_controller.dm

/datum/supply_order
	var/accountnubmer = null //аккаунт, с которого списали деньги
	var/payer = null
	var/sum_money = 0 //сумма, списанная с аккаунта

/datum/nano_module/program/supply
	var/card_inserted
	var/card_use = FALSE
	var/datum/money_account/custom_account
	var/money
	var/datum/extension/interactive/ntos/os
	var/obj/item/stock_parts/computer/card_slot/card_slot

/datum/nano_module/program/supply/print_order(datum/supply_order/O, mob/user)
	if(!O)
		return

	var/t = ""
	t += "<h3>[GLOB.using_map.station_name] Supply Requisition Reciept</h3><hr>"
	t += "INDEX: #[O.ordernum]<br>"
	t += "TIME: [O.timestamp]<br>"
	t += "REQUESTED BY: [html_encode(O.orderedby)]<br>"
	t += "PAID BY: [html_encode(O.payer)]<br>"
	t += "RANK: [html_encode(O.orderedrank)]<br>"
	t += "REASON: [html_encode(O.reason)]<br>"
	t += "SUPPLY CRATE TYPE: [O.object.name]<br>"
	if(O.ordered_item_name)
		t += "SELECTED PART: [O.ordered_item_name]<br>"
	t += "ACCESS RESTRICTION: [get_access_desc(O.object.access)]<br>"
	t += "CONTENTS:<br>"
	if(O.ordered_item_name)
		t += "<ul><li>[O.ordered_item_name]</li></ul>"
	else
		t += O.object.manifest
	t += "<hr>"
	print_text(t, user)


/datum/nano_module/program/supply/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/supply/proc/sync_categories()
	var/singleton/security_state/security_state = GET_SINGLETON(GLOB.using_map.security_state)
	if(!LAZYLEN(category_names) || !LAZYLEN(category_contents) || current_security_level != security_state.current_security_level || emagged_memory != emagged)
		generate_categories()
		current_security_level = security_state.current_security_level
		emagged_memory = emagged
		if(selected_category && !(selected_category in category_names))
			selected_category = null
		return TRUE
	return FALSE

/datum/nano_module/program/supply/tgui_interact(mob/user, datum/tgui/ui)
	if(sync_categories())
		update_tgui_static_data_for_all_viewers()
		if(ui || SStgui.get_open_ui(user, src))
			return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosSupply", name)
		ui.open()

/datum/nano_module/program/supply/tgui_static_data(mob/user)
	sync_categories()
	var/datum/shuttle/autodock/ferry/supply/shuttle = SSsupply.shuttle
	return list(
		"currency" = GLOB.using_map.local_currency_name,
		"currency_short" = GLOB.using_map.local_currency_name_short,
		"shuttle_name" = shuttle?.name || "Supply Shuttle",
		"is_NTOS" = istype(nano_host(), /obj/item/modular_computer),
		"categories" = category_names,
		"possible_purchases" = selected_category ? (category_contents[selected_category] || list()) : list(),
	)

/datum/nano_module/program/supply/tgui_state(mob/user)
	return !program && issilicon(nano_host()) ? GLOB.tgui_self_state : ..()

/datum/nano_module/program/supply/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/is_admin = emagged || check_access(user, admin_access) || istype(user, /mob/living/silicon/ai)

	data["is_admin"] = !!is_admin
	if(is_admin)
		data["shopping_cart_length"] = length(SSsupply.shoppinglist)
		data["request_length"] = length(SSsupply.requestlist)
	data["screen"] = screen
	var/datum/money_account/cargo_acc = department_accounts["Снабжения"]
	data["credits"] = cargo_acc?.money || 0
	os = get_extension(nano_host(), /datum/extension/interactive/ntos)
	if(os)
		card_slot = os.get_component(PART_CARD)
	card_inserted = FALSE
	if(card_slot?.stored_card)
		card_inserted = TRUE
		custom_account = get_account(card_slot.stored_card.associated_account_number)
		if(custom_account)
			money = custom_account.money
			data["money"] = money
			data["card_use"] = !!card_use
	else
		card_use = FALSE

	data["card_inserted"] = card_inserted
	switch(screen)
		if(1)// Main ordering menu
			if(selected_category)
				data["category"] = selected_category
				data["showing_contents_of"] = showing_contents_of_ref
				data["contents_of_order"] = showing_contents_of_ref ? contents_of_order : list()

		if(2)// Statistics screen with credit overview
			var/list/point_breakdown = list()
			for(var/tag in SSsupply.point_source_descriptions)
				var/entry = list()
				entry["desc"] = SSsupply.point_source_descriptions[tag]
				entry["points"] = SSsupply.point_sources[tag] || 0
				point_breakdown += list(entry) //Make a list of lists, don't flatten
			data["point_breakdown"] = point_breakdown
			data["can_print"] = !!can_print()

		if(3)// Shuttle monitoring and control
			var/datum/shuttle/autodock/ferry/supply/shuttle = SSsupply.shuttle
			if(istype(shuttle))
				data["shuttle_location"] = shuttle.at_station() ? GLOB.using_map.name : "Remote location"
			else
				data["shuttle_location"] = "No Connection"
			data["shuttle_status"] = get_shuttle_status()
			data["shuttle_can_control"] = !!shuttle?.can_launch()

		if(4)// Order processing
			if(is_admin) // No bother sending all of this if the user can't see it.
				var/list/cart[0]
				var/list/requests[0]
				var/list/done[0]
				for(var/datum/supply_order/SO in SSsupply.shoppinglist)
					cart.Add(order_to_nanoui(SO, SUPPLY_LIST_ID_CART))
				for(var/datum/supply_order/SO in SSsupply.requestlist)
					requests.Add(order_to_nanoui(SO, SUPPLY_LIST_ID_REQUEST))
				for(var/datum/supply_order/SO in SSsupply.donelist)
					done.Add(order_to_nanoui(SO, SUPPLY_LIST_ID_DONE))
				data["cart"] = cart
				data["requests"] = requests
				data["done"] = done
				data["can_print"] = !!can_print()
				data["notifications_enabled"] = !!notifications_enabled

	return data

/datum/nano_module/program/supply/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return TRUE

	var/mob/user = ui.user

	switch(action)
		if("use_card")
			if(card_slot?.stored_card)
				custom_account = get_account(card_slot.stored_card.associated_account_number)
				if(!custom_account || custom_account.suspended)
					to_chat(user, SPAN_WARNING("Card is invalid or suspended."))
					card_use = FALSE
					return TRUE
				card_use = !card_use
			return TRUE

		if("select_category")
			clear_order_contents()
			var/categories_changed = sync_categories()
			var/next_category = params["category"]
			if(istext(next_category) && (next_category in category_names) && next_category != selected_category)
				selected_category = next_category
				categories_changed = TRUE
			if(categories_changed)
				update_tgui_static_data_for_all_viewers()
				return FALSE
			return TRUE

		if("set_screen")
			clear_order_contents()
			var/next_screen = istext(params["screen"]) ? text2num(params["screen"]) : params["screen"]
			if(isnum(next_screen) && (next_screen in list(1, 2, 3, 4)))
				screen = next_screen
			return TRUE

		if("show_contents")
			if(istext(params["ref"]))
				generate_order_contents(params["ref"])
			return TRUE

		if("hide_contents")
			clear_order_contents()
			return TRUE

		if("order")
			clear_order_contents()
			var/singleton/hierarchy/supply_pack/P = locate(params["ref"]) in SSsupply.master_supply_list
			if(!istype(P))
				return TRUE

			if((P.hidden || P.contraband || !P.sec_available()) && !emagged)
				return TRUE

			var/ordered_item
			var/ordered_item_name
			var/singleton/hierarchy/supply_pack/prosthesis/prosthetic_pack = P
			if(istype(prosthetic_pack) && prosthetic_pack.select_part)
				if(!istext(params["order_part"]) || !length(params["order_part"]))
					generate_order_contents(params["ref"])
					to_chat(user, SPAN_NOTICE("Select which prosthetic part to order."))
					return TRUE
				ordered_item_name = params["order_part"]
				ordered_item = prosthetic_pack.part_options[ordered_item_name]
				if(!ispath(ordered_item, /obj/item))
					return TRUE

			var/reason = tgui_input_text(user, "Why do you require this item?", "Order Reason", max_length = MAX_MESSAGE_LEN, encode = FALSE)
			if(isnull(reason) || QDELETED(src))
				return TRUE
			if(tgui_status(user, state) != STATUS_INTERACTIVE)
				to_chat(user, SPAN_WARNING("Order cancelled: lost connection to console."))
				return TRUE
			if(!length(trimtext(reason)))
				reason = "No reason provided"

			var/idname = "*None Provided*"
			var/idrank = "*None Provided*"
			if(ishuman(user))
				if(!card_use || !card_slot?.stored_card)
					var/mob/living/carbon/human/H = user
					idname = H.get_authentification_name()
					idrank = H.get_assignment()
				else
					idname = card_slot.stored_card.registered_name
					idrank = card_slot.stored_card.assignment
			else if(issilicon(user))
				idname = user.real_name

			var/order_cost = P.cost * CARGO_POINT_TO_THALLER
			var/datum/money_account/order_account = department_accounts["Снабжения"]
			var/order_payer = "None Provided"
			var/paying_with_card = FALSE
			if(card_use && card_slot?.stored_card)
				custom_account = get_account(card_slot.stored_card.associated_account_number)
				if(!custom_account || custom_account.suspended)
					to_chat(user, SPAN_WARNING("Card is invalid or suspended."))
					return TRUE
				if(custom_account.money < order_cost)
					to_chat(user, SPAN_WARNING("Not enough funds to purchase \the [P.name]!"))
					return TRUE
				paying_with_card = TRUE

			SSsupply.ordernum++

			var/datum/supply_order/O = new /datum/supply_order()
			O.ordernum = SSsupply.ordernum
			O.timestamp = stationtime2text()
			O.object = P
			O.orderedby = idname
			O.reason = reason
			O.orderedrank = idrank
			O.comment = ordered_item_name ? "[ordered_item_name] #[O.ordernum]" : "#[O.ordernum]"
			O.ordered_item = ordered_item
			O.ordered_item_name = ordered_item_name
			O.accountnubmer = order_account
			O.sum_money = order_cost
			O.payer = order_payer
			if(paying_with_card)
				custom_account.transfer(department_accounts["Снабжения"], O.sum_money, "Order of [P.name]. Order number [O.ordernum]")
				O.accountnubmer = custom_account
				O.payer = card_slot.stored_card.registered_name

			SSsupply.requestlist += O
			to_chat(user, SPAN_NOTICE("Order #[O.ordernum] ([P.name]) submitted to Cargo."))

			if(can_print() && tgui_alert(user, "Would you like to print a confirmation receipt?", "Print receipt?", list("Yes", "No")) == "Yes")
				print_order(O, user)
			return TRUE

		if("print_summary")
			if(!can_print())
				return TRUE
			print_summary(user)
			return TRUE

	// Items requiring cargo access go below this entry. Other items go above.
	if(!emagged && !check_access(user, admin_access) && !istype(user, /mob/living/silicon/ai))
		return TRUE

	switch(action)
		if("launch_shuttle")
			var/datum/shuttle/autodock/ferry/supply/shuttle = SSsupply.shuttle
			if(!shuttle)
				to_chat(user, SPAN_WARNING("Error connecting to the shuttle."))
				return TRUE
			if(shuttle.at_station())
				if(shuttle.forbidden_atoms_check())
					to_chat(user, SPAN_WARNING("For safety reasons the automated supply shuttle cannot transport live organisms, classified nuclear weaponry or homing beacons."))
				else
					shuttle.launch(user)
			else
				shuttle.launch(user)
				var/datum/radio_frequency/frequency = radio_controller.return_frequency(1435)
				if(!frequency)
					return TRUE

				var/datum/signal/status_signal = new
				status_signal.source = src
				status_signal.transmission_method = 1
				status_signal.data["command"] = "supply"
				frequency.post_signal(src, status_signal)
			return TRUE

		if("approve_order")
			var/id = istext(params["id"]) ? text2num(params["id"]) : params["id"]
			var/datum/supply_order/SO = find_order_by_id(id, SSsupply.requestlist)
			var/datum/money_account/cargo_acc = department_accounts["Снабжения"]
			if(SO && cargo_acc)
				var/order_cost = SO.object.cost * CARGO_POINT_TO_THALLER
				if(order_cost > cargo_acc.money)
					to_chat(user, SPAN_WARNING("Not enough funds to purchase \the [SO.object.name]!"))
				else
					SSsupply.requestlist -= SO
					SSsupply.shoppinglist += SO
					cargo_acc.money -= order_cost
			else
				to_chat(user, SPAN_WARNING("Could not find order number [id] to approve."))
			return TRUE

		if("order_back_to_pending")
			var/id = istext(params["id"]) ? text2num(params["id"]) : params["id"]
			var/datum/supply_order/SO = find_order_by_id(id, SSsupply.shoppinglist)
			if(SO)
				SSsupply.requestlist += SO
				SSsupply.shoppinglist -= SO
				department_accounts["Снабжения"].money += SO.object.cost * CARGO_POINT_TO_THALLER
			else
				to_chat(user, SPAN_WARNING("Could not find order number [id] to move back to pending."))
			return TRUE

		if("deny_order")
			var/id = istext(params["id"]) ? text2num(params["id"]) : params["id"]
			var/datum/supply_order/SO = find_order_by_id(id, SSsupply.requestlist)
			if(SO)
				SSsupply.requestlist -= SO
				department_accounts["Снабжения"].transfer(SO.accountnubmer, SO.sum_money , "Deny of order [SO.ordernum]")
			else
				to_chat(user, SPAN_WARNING("Could not find order number [id] to deny."))
			return TRUE

		if("cancel_order")
			var/id = istext(params["id"]) ? text2num(params["id"]) : params["id"]
			var/datum/supply_order/SO = find_order_by_id(id, SSsupply.shoppinglist)
			if(SO)
				SSsupply.shoppinglist -= SO
				department_accounts["Снабжения"].money += SO.object.cost * CARGO_POINT_TO_THALLER
			else
				to_chat(user, SPAN_WARNING("Could not find order number [id] to cancel."))
			return TRUE

		if("delete_order")
			var/id = istext(params["id"]) ? text2num(params["id"]) : params["id"]
			var/datum/supply_order/SO = find_order_by_id(id, SSsupply.donelist)
			if(SO)
				SSsupply.donelist -= SO
			else
				to_chat(user, SPAN_WARNING("Could not find order number [id] to delete."))
			return TRUE

		if("print_receipt")
			if(!can_print())
				to_chat(user, SPAN_WARNING("No printer connected to print receipts."))
				return TRUE

			var/id = istext(params["id"]) ? text2num(params["id"]) : params["id"]
			var/list_id = istext(params["list_id"]) ? text2num(params["list_id"]) : params["list_id"]
			var/list/list_to_search
			switch(list_id)
				if(SUPPLY_LIST_ID_CART)
					list_to_search = SSsupply.shoppinglist
				if(SUPPLY_LIST_ID_REQUEST)
					list_to_search = SSsupply.requestlist
				if(SUPPLY_LIST_ID_DONE)
					list_to_search = SSsupply.donelist
				else
					to_chat(user, SPAN_WARNING("Invalid list ID for order number [id]. Receipt not printed."))
					return TRUE

			var/datum/supply_order/SO = find_order_by_id(id, list_to_search)
			if(SO)
				print_order(SO, user)
			else
				to_chat(user, SPAN_WARNING("Could not find order number [id] to print receipt."))
			return TRUE

		if("toggle_notifications")
			notifications_enabled = !notifications_enabled
			return TRUE

	return FALSE


/datum/nano_module/program/supply/generate_categories()
	category_names.Cut()
	category_contents.Cut()
	var/singleton/hierarchy/supply_pack/root = GET_SINGLETON(/singleton/hierarchy/supply_pack)
	for(var/singleton/hierarchy/supply_pack/sp in root.children)
		if(!sp.is_category())
			continue // No children
		category_names.Add(sp.name)
		var/list/category[0]
		for(var/singleton/hierarchy/supply_pack/spc in sp.get_descendents())
			if((spc.hidden || spc.contraband || !spc.sec_available()) && !emagged)
				continue
			var/select_part = FALSE
			var/list/parts
			if(istype(spc, /singleton/hierarchy/supply_pack/prosthesis))
				var/singleton/hierarchy/supply_pack/prosthesis/prosthetic_pack = spc
				select_part = prosthetic_pack.select_part
				if(select_part)
					parts = list()
					var/pack_ref = "\ref[spc]"
					for(var/part_name in prosthetic_pack.part_options)
						parts += list(list(
							"name" = part_name,
							"pack_ref" = pack_ref
						))
			category.Add(list(list(
				"name" = spc.name,
				"cost" = spc.cost * CARGO_POINT_TO_THALLER,
				"ref" = "\ref[spc]",
				"select_part" = select_part,
				"parts" = parts
			)))
		category_contents[sp.name] = category



/datum/nano_module/program/supply/order_to_nanoui(datum/supply_order/SO, list_id)
	return list(list(
		"id" = SO.ordernum,
		"time" = SO.timestamp,
		"object" = SO.ordered_item_name ? "[SO.object.name] - [SO.ordered_item_name]" : SO.object.name,
		"orderer" = SO.orderedby,
		"cost" = SO.object.cost * CARGO_POINT_TO_THALLER,
		"payer" = SO.payer,
		"reason" = SO.reason,
		"list_id" = list_id
		))

#undef CARGO_POINT_TO_THALLER
#undef SUPPLY_LIST_ID_CART
#undef SUPPLY_LIST_ID_REQUEST
#undef SUPPLY_LIST_ID_DONE
