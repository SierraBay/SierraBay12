/*!
 * Copyright (c) 2022 Aleksej Komarov
 * SPDX-License-Identifier: MIT
 */

// [SIERRA-EDIT] - TGChat
SUBSYSTEM_DEF(ping)
	name = "Ping"
	priority = SS_PRIORITY_PING
	init_order = SS_INIT_PING
	wait = 4 SECONDS
	flags = SS_NO_INIT
	runlevels = RUNLEVELS_ALL

	var/list/currentrun = list()

/datum/controller/subsystem/ping/UpdateStat(time)
	if(PreventUpdateStat(time))
		return ..()
	..("P:[length(GLOB.clients)]")

/datum/controller/subsystem/ping/fire(resumed = FALSE)
	// Prepare the new batch of clients
	if(!resumed)
		src.currentrun = GLOB.clients.Copy()

	// De-reference the list for sanic speeds
	var/list/currentrun = src.currentrun

	while(length(currentrun))
		var/client/client = currentrun[length(currentrun)]
		LIST_DEC(currentrun)

		if(client?.tgui_panel?.is_ready())
			// Send a soft ping
			client.tgui_panel.window.send_message("ping/soft", list(
				// Slightly less than the subsystem timer (somewhat arbitrary)
				// to prevent incoming pings from resetting the afk state
				"afk" = client.is_afk(3.5 SECONDS),
			))

		if(MC_TICK_CHECK)
			return
// [/SIERRA-EDIT]
