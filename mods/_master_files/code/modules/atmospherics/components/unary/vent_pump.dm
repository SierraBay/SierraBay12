/obj/machinery/atmospherics/unary/vent_pump/use_tool(obj/item/W, mob/living/user, list/click_params)
	if(isMultitool(W))
		tgui_interact(user)
		return TRUE
	return ..()

/obj/machinery/atmospherics/unary/vent_pump/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/obj/machinery/atmospherics/unary/vent_pump/tgui_status(mob/user, datum/tgui_state/state)
	return min(..(), CanUseTopic(user))

/obj/machinery/atmospherics/unary/vent_pump/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "VentPumpConfig", "[name] Configuration")
		ui.open()

/obj/machinery/atmospherics/unary/vent_pump/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return list(
		"name" = name,
		"releasing" = !!pump_direction,
		"welded" = !!welded,
	)

/obj/machinery/atmospherics/unary/vent_pump/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(action != "toggle_mode")
		return FALSE
	pump_direction = !pump_direction
	wake_from_hibernation()
	to_chat(ui.user, SPAN_NOTICE("The multitool emits a short beep confirming the change."))
	queue_icon_update()
	return TRUE
