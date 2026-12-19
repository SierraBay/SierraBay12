/obj/machinery/computer/rcon/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/computer/rcon/ui_interact(mob/user, ui_key = "rcon", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/computer/rcon/tgui_interact(mob/user, datum/tgui/ui)
	if(!rcon)
		rcon = new(src)
	rcon.tgui_interact(user, ui)
