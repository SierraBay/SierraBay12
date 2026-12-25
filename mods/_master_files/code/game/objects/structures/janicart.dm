/obj/structure/janitorialcart/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/structure/janitorialcart/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/obj/structure/janitorialcart/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "JanitorCart", capitalize(name))
		ui.open()

/obj/structure/janitorialcart/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return list(
		"name" = capitalize(name),
		"water_volume" = reagents ? round(reagents.total_volume) : 0,
		"water_max" = reagents ? reagents.maximum_volume : 180,
		"bag" = mybag ? capitalize(mybag.name) : null,
		"mop" = mymop ? capitalize(mymop.name) : null,
		"spray" = myspray ? capitalize(myspray.name) : null,
		"replacer" = myreplacer ? capitalize(myreplacer.name) : null,
		"signs_count" = signs,
		"signs_max" = 4,
	)

/obj/structure/janitorialcart/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(action != "take" || !isliving(ui.user))
		return FALSE
	var/mob/living/user = ui.user
	var/slot = params["item"]
	if(!istext(slot))
		return FALSE
	switch(slot)
		if("garbage")
			if(!mybag)
				return FALSE
			user.put_in_hands(mybag)
			to_chat(user, SPAN_NOTICE("You take [mybag] from [src]."))
			mybag = null
		if("mop")
			if(!mymop)
				return FALSE
			user.put_in_hands(mymop)
			to_chat(user, SPAN_NOTICE("You take [mymop] from [src]."))
			mymop = null
		if("spray")
			if(!myspray)
				return FALSE
			user.put_in_hands(myspray)
			to_chat(user, SPAN_NOTICE("You take [myspray] from [src]."))
			myspray = null
		if("replacer")
			if(!myreplacer)
				return FALSE
			user.put_in_hands(myreplacer)
			to_chat(user, SPAN_NOTICE("You take [myreplacer] from [src]."))
			myreplacer = null
		if("sign")
			if(!signs)
				return FALSE
			var/obj/item/caution/sign_obj = locate() in src
			if(sign_obj)
				user.put_in_hands(sign_obj)
				to_chat(user, SPAN_NOTICE("You take \a [sign_obj] from [src]."))
				signs--
			else
				warning("[src] signs ([signs]) didn't match contents")
				signs = 0
		else
			return FALSE
	update_icon()
	add_fingerprint(user)
	return TRUE
