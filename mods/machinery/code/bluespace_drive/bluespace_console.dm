/obj/item/stock_parts/circuitboard/bluespace_drive_console
	name = "circuit board (bluespace drive control console)"
	build_path = /obj/machinery/computer/bluespace_drive_console
	origin_tech = list(TECH_DATA = 6, TECH_BLUESPACE = 9)

/datum/design/circuit/bluespace_drive_console
	name = "bluespace drive control console"
	id = "bluespace drive control console"
	req_tech = list(TECH_DATA = 6, TECH_BLUESPACE = 6)
	build_path = /obj/item/stock_parts/circuitboard/bluespace_drive_console
	sort_string = "BASAD"


/**
 * # Bluespace Drive Control Console
 *
 * A computer that controls the linked bluespace drive.
 * Must be placed in the same area as the drive.
 */
/obj/machinery/computer/bluespace_drive_console
	name = "bluespace drive control console"
	desc = "A console used to control the bluespace drive. Displays drive status, fuel levels, and jump parameters."
	icon_keyboard = "generic_key"
	icon_screen = "teleport"
	light_color = "#0e3b69"
	uncreated_component_parts = list(
		/obj/item/stock_parts/console_screen = 1,
		/obj/item/stock_parts/keyboard = 1,
		/obj/item/stock_parts/power/apc/buildable = 1
	)


	/// The bluespace drive this console controls
	var/obj/machinery/bluespace_drive/linked_drive

/obj/machinery/computer/bluespace_drive_console/Initialize()
	. = ..()
	find_drive()

/obj/machinery/computer/bluespace_drive_console/proc/find_drive()
	linked_drive = locate(/obj/machinery/bluespace_drive) in get_area(src)

/obj/machinery/computer/bluespace_drive_console/Destroy()
	linked_drive = null
	. = ..()

/obj/machinery/computer/bluespace_drive_console/attack_ghost(mob/user)
	if(!linked_drive)
		find_drive()
	tgui_interact(user)

/obj/machinery/computer/bluespace_drive_console/attack_hand(mob/user)
	if(..())
		return TRUE
	if(!linked_drive)
		find_drive()
	if(!linked_drive)
		to_chat(user, SPAN_WARNING("No bluespace drive detected in this area!"))
		return
	tgui_interact(user)

/obj/machinery/computer/bluespace_drive_console/tgui_interact(mob/user, datum/tgui/ui)
	if(!linked_drive)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "BluespaceDrive", "Bluespace Drive Control")
		ui.open()

/obj/machinery/computer/bluespace_drive_console/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	if(!linked_drive)
		return list("no_drive" = TRUE)
	return linked_drive.tgui_data(user, ui, state)

/obj/machinery/computer/bluespace_drive_console/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(!linked_drive)
		return FALSE
	return linked_drive.handle_tgui_action(action, params, ui.user)
