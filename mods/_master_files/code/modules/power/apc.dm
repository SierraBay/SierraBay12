#define APC_LOCAL_PCHAN_OFF 0
#define APC_LOCAL_PCHAN_OFF_TEMP 1
#define APC_LOCAL_PCHAN_OFF_AUTO 2
#define APC_LOCAL_PCHAN_ON 3
#define APC_LOCAL_PCHAN_ON_AUTO 4

/obj/machinery/power/apc/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/power/apc/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "Apc", "[area.name] - APC")
		ui.open()

/obj/machinery/power/apc/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/obj/item/cell/cell = get_cell()
	var/obj/item/stock_parts/power/battery/power = get_component_of_type(/obj/item/stock_parts/power/battery)
	var/charge_watts = 0
	if(charging == 1 && power && power.cell)
		charge_watts = max(round((power.cell.charge - power.last_cell_charge) / CELLRATE), 0)
	var/list/data = list(
		"areaName" = area.name,
		"locked" = (locked && !emagged) ? TRUE : FALSE,
		"isOperating" = !!operating,
		"externalPower" = main_status,
		"powerCellStatus" = cell ? round(cell.percent(), 0.1) : null,
		"chargeMode" = !!chargemode,
		"chargingStatus" = charging,
		"totalLoad" = round(lastused_total),
		"totalCharging" = charge_watts,
		"coverLocked" = !!coverlocked,
		"failTime" = failure_timer * 2,
		"shorted" = !!shorted,
		"siliconUser" = (istype(user, /mob/living/silicon) || (isghost(user) && isadmin(user))),
		"powerChannels" = list(
			list(
				"id" = "eqp",
				"title" = "Equipment",
				"powerLoad" = round(lastused_equip),
				"status" = equipment,
				"active" = (equipment >= APC_LOCAL_PCHAN_ON),
				"auto" = (equipment == APC_LOCAL_PCHAN_OFF_AUTO || equipment == APC_LOCAL_PCHAN_ON_AUTO),
			),
			list(
				"id" = "lgt",
				"title" = "Lighting",
				"powerLoad" = round(lastused_light),
				"status" = lighting,
				"active" = (lighting >= APC_LOCAL_PCHAN_ON),
				"auto" = (lighting == APC_LOCAL_PCHAN_OFF_AUTO || lighting == APC_LOCAL_PCHAN_ON_AUTO),
			),
			list(
				"id" = "env",
				"title" = "Environment",
				"powerLoad" = round(lastused_environ),
				"status" = environ,
				"active" = (environ >= APC_LOCAL_PCHAN_ON),
				"auto" = (environ == APC_LOCAL_PCHAN_OFF_AUTO || environ == APC_LOCAL_PCHAN_ON_AUTO),
			),
		),
	)
	return data

/obj/machinery/power/apc/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	if(!istype(usr, /mob/living/silicon) && (locked && !emagged) && !(isghost(usr) && isadmin(usr)))
		to_chat(usr, "You must unlock the panel to use this!")
		return FALSE

	switch(action)
		if("lock")
			coverlocked = !coverlocked
			return TRUE
		if("reboot")
			failure_timer = 0
			update_icon()
			update()
			return TRUE
		if("breaker")
			toggle_breaker()
			return TRUE
		if("cmode")
			set_chargemode(!chargemode)
			if(!chargemode)
				charging = 0
				update_icon()
			return TRUE
		if("channel")
			var/val = text2num(params["val"])
			if(!(val in list(0, 1, 2)))
				return FALSE
			switch(params["id"])
				if("eqp")
					equipment = setsubsystem(val)
				if("lgt")
					lighting = setsubsystem(val)
				if("env")
					environ = setsubsystem(val)
				else
					return FALSE
			force_update_channels()
			return TRUE
		if("overload")
			if(!istype(usr, /mob/living/silicon))
				return FALSE
			overload_lighting()
			return TRUE
		if("toggleaccess")
			if(!istype(usr, /mob/living/silicon))
				return FALSE
			if(emagged || MACHINE_IS_BROKEN(src) || GET_FLAGS(stat, MACHINE_STAT_MAINT))
				to_chat(usr, "The APC does not respond to the command.")
				return FALSE
			locked = !locked
			update_icon()
			return TRUE

#undef APC_LOCAL_PCHAN_OFF
#undef APC_LOCAL_PCHAN_OFF_TEMP
#undef APC_LOCAL_PCHAN_OFF_AUTO
#undef APC_LOCAL_PCHAN_ON
#undef APC_LOCAL_PCHAN_ON_AUTO