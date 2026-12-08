/*!
 * Copyright (c) 2020 Aleksej Komarov
 * SPDX-License-Identifier: MIT
 */

/client/var/datum/tgui_panel/tgui_panel

/**
 * tgui panel / chat troubleshooting verb
 */
/client/verb/fix_tgui_panel()
	set name = "Fix chat"
	set category = "Special Verbs"
	var/action
	log_tgui(src, "Started fixing.")

	nuke_chat()

	// Failed to fix, using tgalert as fallback
	action = alert(src, "Did that work?", "Fix chat", "Yes", "No, switch to old ui")
	if(action == "No, switch to old ui")
		set_chat_output(FALSE)
		log_tgui(src, "Failed to fix.")

/client/proc/nuke_chat()
	// Catch all solution (kick the whole thing in the pants)
	set_chat_output(FALSE)
	if(!tgui_panel || !istype(tgui_panel))
		log_tgui(src, "tgui_panel datum is missing")
		tgui_panel = new(src, "browseroutput")
	tgui_panel.initialize(force = TRUE)
	// Force show the panel to see if there are any errors
	set_chat_output(TRUE)
