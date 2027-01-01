// HIDDEN UPLINK - Can be stored in anything but the host item has to have a trigger for it.
/* How to create an uplink in 3 easy steps!

 1. All obj/item 's have a hidden_uplink var. By default it's null. Give the item one with "new(src)", it must be in it's contents. Feel free to add "uses".

 2. Code in the triggers. Use check_trigger for this, I recommend closing the item's menu with "close_browser(usr, "window=windowname") if it returns true.
 The var/value is the value that will be compared with the var/target. If they are equal it will activate the menu.

 3. If you want the menu to stay until the users locks his uplink, add an active_uplink_check(mob/user as mob) in your interact/attack_hand proc.
 Then check if it's true, if true return. This will stop the normal menu appearing and will instead show the uplink menu.
*/

/obj/item/device/uplink
	name = "hidden uplink"
	desc = "There is something wrong if you're examining this."
	var/active = 0
	var/datum/uplink_category/category 	= 0		// The current category we are in
	var/exploit_id								// Id of the current exploit record we are viewing

	var/welcome = "Welcome, Operative"	// Welcoming menu message
	var/uses 							// Numbers of crystals
	var/list/ItemsCategory				// List of categories with lists of items
	var/list/ItemsReference				// List of references with an associated item
	var/list/nanoui_items				// List of items for NanoUI use
	var/nanoui_menu = 0					// The current menu we are in
	var/list/nanoui_data = new 			// Additional data for NanoUI use

	var/datum/mind/uplink_owner = null
	var/used_TC = 0
	var/offer_time = 15 MINUTES			//The time increment per discount offered
	var/next_offer_time					//The time a discount will next be offered
	var/datum/uplink_item/discount_item	//The item to be discounted
	var/discount_amount					//The amount as a percent the item will be discounted by
	var/datum/computer_file/program/uplink/program

/obj/item/device/uplink/nano_host()
	return loc

/obj/item/device/uplink/New(atom/location, datum/mind/owner, telecrystals = DEFAULT_TELECRYSTAL_AMOUNT)
	if(!istype(location, /atom))
		CRASH("Invalid spawn location. Expected /atom, was [location ? location.type : "NULL"]")

	..()
	nanoui_data = list()
	update_nano_data()

	src.uplink_owner = owner
	world_uplinks += src
	uses = telecrystals
	START_PROCESSING(SSobj, src)

/obj/item/device/uplink/Destroy()
	uplink_owner = null
	world_uplinks -= src
	STOP_PROCESSING(SSobj, src)
	return ..()

/obj/item/device/uplink/Process()
	if(world.time > next_offer_time)
		next_offer_time = world.time + offer_time
		discount_amount = pick(90;0.9, 80;0.8, 70;0.7, 60;0.6, 50;0.5, 40;0.4, 30;0.3, 20;0.2, 10;0.1)

		var/datum/uplink_item/new_discount_item
		do
			var/datum/uplink_random_selection/uplink_selection = get_uplink_random_selection_by_type(/datum/uplink_random_selection/blacklist)
			new_discount_item = uplink_selection.get_random_item(INFINITY, src)
		// Ensures we only only get items for which we get an actual discount and that this particular uplink can actually view (can buy would risk near-infinite loops).
		while(is_improper_item(new_discount_item, discount_amount))
		if(!new_discount_item)
			return

		discount_item = new_discount_item
		update_nano_data()
// [SIERRA-EDIT] - Update TGUI instead of NanoUI when discount changes
		SStgui.update_uis(src)
// [/SIERRA-EDIT]

/obj/item/device/uplink/proc/is_improper_item(datum/uplink_item/new_discount_item, discount_amount)
	if(!new_discount_item)
		return FALSE

	if(istype(new_discount_item, /datum/uplink_item/item/stealthy_weapons/soap))
		return FALSE

	var/discount_price = round(new_discount_item.cost(uses) * discount_amount)
	if(!discount_price || new_discount_item.cost(uses) == discount_price)
		return TRUE

	if(!new_discount_item.can_view(src))
		return TRUE

	return FALSE

/obj/item/device/uplink/proc/get_item_cost(item_type, item_cost)
	return item_type == discount_item ? max(1, round(item_cost*discount_amount)) : item_cost

// Toggles the uplink on and off. Normally this will bypass the item's normal functions and go to the uplink menu, if activated.
/obj/item/device/uplink/proc/toggle()
	active = !active

// Directly trigger the uplink. Turn on if it isn't already.
/obj/item/device/uplink/proc/trigger(mob/user as mob)
	if(!active)
		toggle()
	interact(user)

// Checks to see if the value meets the target. Like a frequency being a traitor_frequency, in order to unlock a headset.
// If true, it accesses trigger() and returns 1. If it fails, it returns false. Use this to see if you need to close the
// current item's menu.
/obj/item/device/uplink/proc/check_trigger(mob/user as mob, value, target)
	if(value == target)
		trigger(user)
		return 1
	return 0

/*
	NANO UI FOR UPLINK WOOP WOOP
*/
// [SIERRA-EDIT] - Replace NanoUI backend with TGUI backend
/obj/item/device/uplink/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, uistate = GLOB.inventory_state)
	tgui_interact(user)

/obj/item/device/uplink/tgui_host(mob/user)
	return loc

/obj/item/device/uplink/tgui_state(mob/user)
	return GLOB.tgui_inventory_state

/obj/item/device/uplink/tgui_status(mob/user, datum/tgui_state/state)
	if(!active)
		return STATUS_CLOSE
	return ..()

/obj/item/device/uplink/ui_assets(mob/user)
	return list(get_asset_datum(/datum/asset/simple/paper))

/obj/item/device/uplink/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "SyndicateUplink", "Remote Uplink")
		ui.open()

/obj/item/device/uplink/tgui_static_data(mob/user)
	return list(
		"welcome" = welcome,
	)

/obj/item/device/uplink/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list(
		"crystals" = uses,
		"menu" = nanoui_menu,
		"discount_category" = discount_item ? discount_item.category.name : "",
		"discount_name" = discount_item ? discount_item.name : "",
		"discount_amount" = (discount_item && isnum(discount_amount)) ? round((1 - discount_amount) * 100) : 0,
		"offer_expiry" = next_offer_time ? worldtime2stationtime(next_offer_time) : "",
	)
	update_nano_data()
	data += nanoui_data
	return data

// Interaction code. Gathers a list of items purchasable from the parent uplink and displays it. It also adds a lock button.
/obj/item/device/uplink/interact(mob/user)
	tgui_interact(user)

/obj/item/device/uplink/CanUseTopic()
	if(!active)
		return STATUS_CLOSE
	return ..()

// The purchasing code.
/obj/item/device/uplink/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/mob/user = ui.user
	switch(action)
		if("buy_item")
			var/ref = params["ref"]
			if(!istext(ref))
				return FALSE
			var/datum/uplink_item/UI = locate(ref) in uplink.items
			if(!UI || !UI.can_view(src))
				return FALSE
			UI.buy(src, user)
			return TRUE
		if("lock")
			toggle()
			SStgui.close_user_uis(user, src)
			if(program)
				program.authenticated = FALSE
				program.computer.kill_program(program)
			return TRUE
		if("return")
			nanoui_menu = round(nanoui_menu / 10)
			return TRUE
		if("menu")
			var/target_menu = params["menu"]
			if(!isnum(target_menu) || !(target_menu in list(0, 1, 2, 21)))
				return FALSE
			if(target_menu == 1)
				var/cat_ref = params["category"]
				var/datum/uplink_category/cat = istext(cat_ref) ? (locate(cat_ref) in uplink.categories) : null
				if(!cat || !cat.can_view(src))
					return FALSE
				category = cat
			else if(target_menu == 21)
				var/rec_id = params["id"]
				if(!isnum(rec_id))
					return FALSE
				exploit_id = rec_id
			nanoui_menu = target_menu
			return TRUE
// [/SIERRA-EDIT]

/obj/item/device/uplink/proc/update_nano_data()
	if(nanoui_menu == 0)
		var/categories[0]
		for(var/datum/uplink_category/category in uplink.categories)
			if(category.can_view(src))
				categories[LIST_PRE_INC(categories)] = list("name" = category.name, "ref" = "\ref[category]")
		nanoui_data["categories"] = categories
	else if(nanoui_menu == 1)
		var/items[0]
// [SIERRA-EDIT] - Guard missing category and pass plain decoded description text for TGUI
		if(istype(category))
			for(var/datum/uplink_item/item in category.items)
				if(item.can_view(src))
					var/cost = item.cost(uses, src)
					if(!cost) cost = "???"
					var/desc_text = item.description()
					desc_text = desc_text ? html_decode(strip_html_properly(replacetext(desc_text, "<br>", "\n"))) : ""
					items[LIST_PRE_INC(items)] = list("name" = html_decode(item.name()), "description" = desc_text, "can_buy" = item.can_buy(src), "cost" = cost, "ref" = "\ref[item]")
// [/SIERRA-EDIT]
		nanoui_data["items"] = items
	else if(nanoui_menu == 2)
		var/permanentData[0]
		for(var/datum/computer_file/report/crew_record/L in GLOB.all_crew_records)
			permanentData[LIST_PRE_INC(permanentData)] = list(Name = L.get_name(),"id" = L.uid, "exploit" = length(L.get_antagRecord()))
		nanoui_data["exploit_records"] = permanentData
	else if(nanoui_menu == 21)
		nanoui_data["exploit_exists"] = 0

		for(var/datum/computer_file/report/crew_record/L in GLOB.all_crew_records)
			if(L.uid == exploit_id)
				nanoui_data["exploit"] = L.generate_nano_data()
				nanoui_data["exploit_exists"] = 1
				break

// I placed this here because of how relevant it is.
// You place this in your uplinkable item to check if an uplink is active or not.
// If it is, it will display the uplink menu and return 1, else it'll return false.
// If it returns true, I recommend closing the item's normal menu with "close_browser(user, "window=name")"
/obj/item/proc/active_uplink_check(mob/user as mob)
	// Activates the uplink if it's active
	if(src.hidden_uplink)
		if(src.hidden_uplink.active)
			src.hidden_uplink.trigger(user)
			return 1
	return 0

// PRESET UPLINKS
// A collection of preset uplinks.
//
// Includes normal radio uplink, multitool uplink,
// implant uplink (not the implant tool) and a preset headset uplink.

/obj/item/device/radio/uplink/New(loc, owner, amount)
	..()
	hidden_uplink = new(src, owner, amount)

/obj/item/device/radio/uplink/attack_self(mob/user as mob)
	if(hidden_uplink)
		hidden_uplink.trigger(user)

/obj/item/device/multitool/uplink/New(loc, owner)
	..()
	hidden_uplink = new(src, owner)

/obj/item/device/multitool/uplink/attack_self(mob/user as mob)
	if(hidden_uplink)
		hidden_uplink.trigger(user)

/obj/item/device/radio/headset/uplink
	traitor_frequency = 1445

/obj/item/device/radio/headset/uplink/New()
	..()
	hidden_uplink = new(src)

// [SIERRA-EDIT] - Use TGUI contained state for contained uplinks
/obj/item/device/uplink/contained/tgui_state(mob/user)
	return GLOB.tgui_contained_state

/obj/item/device/uplink/contained/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, uistate = GLOB.contained_state)
	return ..()
// [/SIERRA-EDIT]
