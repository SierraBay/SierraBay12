#define JAMMER_MAX_RANGE world.view*2
#define JAMMER_POWER_CONSUMPTION(tick_delay) ((max(0.75, range)**2 * jammer_method.energy_cost * tick_delay) / 20)

/obj/item/device/suit_sensor_jammer
	name = "small device"
	desc = "This object menaces with tiny, dull spikes of plastic."
	icon = 'icons/obj/suit_jammer.dmi'
	icon_state = "jammer"
	w_class = ITEM_SIZE_SMALL
	var/active = FALSE
	var/range = 2 // This is a radius, thus a range of 7 covers the entire visible screen
	var/obj/item/cell/bcell = /obj/item/cell/high
	var/suit_sensor_jammer_method/jammer_method
	var/list/suit_sensor_jammer_methods_by_type
	var/list/suit_sensor_jammer_methods

/obj/item/device/suit_sensor_jammer/New()
	..()
	if(ispath(bcell))
		bcell = new bcell(src)
	suit_sensor_jammer_methods = list()
	suit_sensor_jammer_methods_by_type = list()
	for(var/jammer_method_type in subtypesof(/suit_sensor_jammer_method))
		var/new_method = new jammer_method_type(src, TYPE_PROC_REF(/obj/item/device/suit_sensor_jammer, may_process_crew_data))
		dd_insertObjectList(suit_sensor_jammer_methods, new_method)
		suit_sensor_jammer_methods_by_type[jammer_method_type] = new_method
	jammer_method = suit_sensor_jammer_methods[1]
	update_icon()

/obj/item/device/suit_sensor_jammer/Destroy()
	. = ..()
	qdel(bcell)
	bcell = null
	jammer_method = null
	for(var/method in suit_sensor_jammer_methods)
		qdel(method)
	suit_sensor_jammer_methods = null
	suit_sensor_jammer_methods_by_type = null
	disable()

/obj/item/device/suit_sensor_jammer/attack_self(mob/user)
// [SIERRA-EDIT] - Switch suit sensor jammer UI from NanoUI to TGUI
	tgui_interact(user)
// [/SIERRA-EDIT]

/obj/item/device/suit_sensor_jammer/get_cell()
	return bcell


/obj/item/device/suit_sensor_jammer/use_tool(obj/item/tool, mob/user, list/click_params)
	// Crowbar - Remove cell
	if (isCrowbar(tool))
		if (!bcell)
			USE_FEEDBACK_FAILURE("\The [src] has no cell to remove.")
			return TRUE
		disable()
		user.put_in_hands(bcell)
		user.visible_message(
			SPAN_NOTICE("\The [user] removes \a [bcell] from \a [src] with \a [tool]."),
			SPAN_NOTICE("You remove \the [bcell] from \the [src] with \the [tool].")
		)
		bcell = null
		return TRUE

	// Power Cell - Install cell
	if (istype(tool, /obj/item/cell))
		if (bcell)
			USE_FEEDBACK_FAILURE("\The [src] already has \a [bcell] installed.")
			return TRUE
		if (!user.unEquip(tool, src))
			FEEDBACK_UNEQUIP_FAILURE(user, tool)
			return TRUE
		bcell = tool
		user.visible_message(
			SPAN_NOTICE("\The [user] installs \a [tool] into \a [src]."),
			SPAN_NOTICE("you install \the [tool] into \the [src].")
		)
		return TRUE

	return ..()


/obj/item/device/suit_sensor_jammer/on_update_icon()
	ClearOverlays()
	if(bcell)
		var/percent = bcell.percent()
		switch(percent)
			if(0 to 25)
				AddOverlays("forth_quarter")
			if(25 to 50)
				AddOverlays("one_quarter")
				AddOverlays("third_quarter")
			if(50 to 75)
				AddOverlays("two_quarters")
				AddOverlays("second_quarter")
			if(75 to 99)
				AddOverlays("three_quarters")
				AddOverlays("first_quarter")
			else
				AddOverlays("four_quarters")

		if(active)
			AddOverlays("active")

/obj/item/device/suit_sensor_jammer/emp_act(severity)
	..()
	if(bcell)
		bcell.emp_act(severity)

	if(prob(70/severity))
		enable()
	else
		disable()

	if(prob(90/severity))
		set_method(suit_sensor_jammer_methods_by_type[/suit_sensor_jammer_method/random])
	else
		set_method(pick(suit_sensor_jammer_methods))

	var/new_range = range + (rand(0,6) / severity) - (rand(0,3) / severity)
	set_range(new_range)

/obj/item/device/suit_sensor_jammer/examine(mob/user, distance)
	. = ..()
	if(distance <= 3)
		var/list/message = list()
		message += "This device appears to be [active ? "" : "in"]active and "
		if(bcell)
			message += "displays a charge level of [bcell.percent()]%."
		else
			message += "is lacking a cell."
		to_chat(user, jointext(message,.))

/obj/item/device/suit_sensor_jammer/CanUseTopic(user, state)
	if(!bcell || bcell.charge <= 0)
		return STATUS_CLOSE
	return ..()

// [SIERRA-EDIT] - Replace NanoUI backend with TGUI backend
/obj/item/device/suit_sensor_jammer/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/item/device/suit_sensor_jammer/tgui_state(mob/user)
	return GLOB.tgui_hands_state

/obj/item/device/suit_sensor_jammer/tgui_status(mob/user, datum/tgui_state/state)
	if(!bcell || bcell.charge <= 0)
		return STATUS_CLOSE
	return ..()

/obj/item/device/suit_sensor_jammer/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "SuitSensorJammer", "Sensor Jammer")
		ui.open()

/obj/item/device/suit_sensor_jammer/tgui_static_data(mob/user)
	var/list/methods = list()
	for(var/suit_sensor_jammer_method/ssjm in suit_sensor_jammer_methods)
		methods += list(list(
			"name" = ssjm.name,
			"cost" = ssjm.energy_cost,
			"ref" = "\ref[ssjm]",
		))
	return list(
		"max_range" = JAMMER_MAX_RANGE,
		"methods" = methods,
	)

/obj/item/device/suit_sensor_jammer/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return list(
		"active" = active,
		"current_charge" = bcell ? round(bcell.charge, 1) : 0,
		"max_charge" = bcell ? bcell.maxcharge : 0,
		"range" = range,
		"current_method" = "\ref[jammer_method]",
		"current_cost" = jammer_method.energy_cost,
		"total_cost" = ceil(JAMMER_POWER_CONSUMPTION(10)),
	)

/obj/item/device/suit_sensor_jammer/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("enable_jammer")
			enable()
			return TRUE
		if("disable_jammer")
			disable()
			return TRUE
		if("increase_range")
			set_range(range + 1)
			return TRUE
		if("decrease_range")
			set_range(range - 1)
			return TRUE
		if("set_range")
			var/new_range = params["range"]
			if(!isnum(new_range))
				return FALSE
			set_range(round(new_range))
			return TRUE
		if("select_method")
			var/ref = params["ref"]
			if(!istext(ref))
				return FALSE
			var/suit_sensor_jammer_method/method = locate(ref) in suit_sensor_jammer_methods
			if(!method)
				return FALSE
			set_method(method)
			return TRUE
// [/SIERRA-EDIT]

/obj/item/device/suit_sensor_jammer/Process(wait)
	if(bcell)
		// With a range of 2 and jammer cost of 3 the default (high capacity) cell will last for almost 14 minutes, give or take
		// 10000 / (2^2 * 3 / 10) ~= 8333 ticks ~= 13.8 minutes
		var/deduction = JAMMER_POWER_CONSUMPTION(wait)
		if(!bcell.use(deduction))
			disable()
	else
		disable()
	update_icon()

/obj/item/device/suit_sensor_jammer/proc/enable()
	if(active)
		return FALSE
	active = TRUE
	START_PROCESSING(SSobj, src)
	jammer_method.enable()
	update_icon()
	return TRUE

/obj/item/device/suit_sensor_jammer/proc/disable()
	if(!active)
		return FALSE
	active = FALSE
	jammer_method.disable()
	STOP_PROCESSING(SSobj, src)
	update_icon()
	return TRUE

/obj/item/device/suit_sensor_jammer/proc/set_range(new_range)
	range = clamp(new_range, 0, JAMMER_MAX_RANGE) // 0 range still covers the current turf
	return range != new_range

/obj/item/device/suit_sensor_jammer/proc/set_method(suit_sensor_jammer_method/sjm)
	if(sjm == jammer_method)
		return
	if(active)
		jammer_method.disable()
		sjm.enable()
	jammer_method = sjm

/obj/item/device/suit_sensor_jammer/proc/may_process_crew_data(mob/living/carbon/human/H, obj/item/clothing/under/C, turf/pos)
	if(!pos)
		return FALSE
	var/turf/T = get_turf(src)
	return T && T.z == pos.z && get_dist(T, pos) <= range

#undef JAMMER_MAX_RANGE
#undef JAMMER_POWER_CONSUMPTION
