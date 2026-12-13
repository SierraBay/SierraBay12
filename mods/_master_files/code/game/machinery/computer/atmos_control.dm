/obj/machinery/computer/atmoscontrol/Destroy()
	QDEL_NULL(atmos_control)
	return ..()

/obj/machinery/computer/atmoscontrol/emag_act(remaining_carges, mob/user)
	if(!emagged)
		user.visible_message(
			SPAN_WARNING("\The [user] does something \the [src], causing the screen to flash!"),
			SPAN_WARNING("You cause the screen to flash as you gain full control."),
			"You hear an electronic warble."
		)
		if(!atmos_control)
			atmos_control = new(src, req_access, monitored_alarm_ids)
		atmos_control.emagged = TRUE
		return TRUE

/obj/machinery/computer/atmoscontrol/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/computer/atmoscontrol/ui_interact(mob/user)
	tgui_interact(user)

/obj/machinery/computer/atmoscontrol/tgui_interact(mob/user, datum/tgui/ui)
	if(!atmos_control)
		atmos_control = new(src, req_access, monitored_alarm_ids)
	atmos_control.tgui_interact(user, ui)
