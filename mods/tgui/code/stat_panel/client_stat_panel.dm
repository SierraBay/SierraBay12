/client/var/datum/tgui_window/stat_panel
/client/var/stat_tab = "Status"
/client/var/list/panel_tabs = list()
/client/var/list/stat_panel_atoms = list()
/client/var/list/stat_panel_custom_tabs = list()
/client/var/list/stat_panel_turf_atoms
/client/var/list/stat_panel_turf_counts
/client/var/stat_panel_turf_min = 0
/client/var/stat_panel_turf_max = 30

/client/proc/initialize_stat_panel()
	set waitfor = FALSE
	// Minimal sleep to defer past /client/New() even during RUNLEVEL_INIT.
	sleep(1)
	if(QDELETED(src) || !stat_panel)
		return
	stat_panel.initialize(
		inline_html = file2text("html/statbrowser.html"),
		inline_js = file2text("html/statbrowser.js"),
		inline_css = file2text("html/statbrowser.css"),
	)
	addtimer(new Callback(src, PROC_REF(check_panel_loaded)), 30 SECONDS)

/client/proc/check_panel_loaded()
	if(QDELETED(src) || stat_panel?.is_ready())
		return
	to_chat(src, SPAN_CLASS("userdanger", "Statpanel failed to load, click <a href='byond://?src=[TGUI_REF(src)];reload_statbrowser=1'>HERE</a> to reload the panel."))

/// Annotation type for DM verb/proc path metadata (not instantiated).
/procpath
	var/name = null as text|null
	var/desc = null as text|null
	var/category = null as text|null
	var/invisibility = null as num|null
	var/hidden = null as num|null

/// Compiles a full list of verbs and sends it to the statbrowser.
/client/proc/init_verbs()
	if(!stat_panel)
		return
	var/list/verblist = list()
	var/list/verbstoprocess = verbs.Copy()
	if(mob)
		verbstoprocess += mob.verbs
		for(var/atom/movable/thing as anything in mob.contents)
			verbstoprocess += thing.verbs
	panel_tabs.Cut()
	for(var/thing in verbstoprocess)
		var/procpath/verb_to_init = thing
		if(!verb_to_init)
			continue
		if(verb_to_init.hidden)
			continue
		if(!istext(verb_to_init.category))
			continue
		panel_tabs |= verb_to_init.category
		verblist += list(list(verb_to_init.category, verb_to_init.name))
	stat_panel.send_message("init_verbs", list(
		"panel_tabs" = panel_tabs,
		"verblist" = verblist,
	))

/client/proc/on_stat_panel_message(type, payload)
	switch(type)
		if("ready")
			init_verbs()
			if(holder && mob && check_rights(R_DEBUG, FALSE, mob))
				panel_tabs |= "MC"
				stat_panel.send_message("add_mc_tab", TGUI_REF(holder))
			SSstatpanels.immediate_send_stat_data(src)
			SSstatpanels.sync_custom_tabs(src)
			tgui_panel?.window?.send_message("statpanel/ready")
			return TRUE
		if("Update-Verbs")
			init_verbs()
			return TRUE
		if("Remove-Tabs")
			if(islist(payload) && istext(payload["tab"]))
				panel_tabs -= payload["tab"]
			return TRUE
		if("Send-Tabs")
			if(islist(payload) && istext(payload["tab"]))
				panel_tabs |= payload["tab"]
			return TRUE
		if("Reset-Tabs")
			panel_tabs = list()
			return TRUE
		if("Set-Tab")
			if(islist(payload) && istext(payload["tab"]))
				stat_tab = payload["tab"]
				SSstatpanels.immediate_send_stat_data(src)
			return TRUE
		if("Listedturf-Scroll")
			if(!islist(payload))
				return TRUE
			if(payload["min"] == payload["max"])
				SSstatpanels.refresh_client_obj_view(src)
			else if(isnum(payload["min"]) && isnum(payload["max"]))
				SSstatpanels.refresh_client_obj_view(src, payload["min"], payload["max"])
			return TRUE
		if("Resend-Asset")
			if(istext(payload))
				SSassets.transport.send_assets(src, list(payload))
			return TRUE
		if("Debug-Stat-Entry")
			if(!islist(payload) || !check_rights(R_DEBUG, FALSE, mob))
				return TRUE
			var/datum/stat_item = locate(payload["stat_item_uid"])
			if(!istype(stat_item))
				return TRUE
			debug_variables(stat_item)
			return TRUE
		if("Statpanel-Click")
			handle_statpanel_click(payload)
			return TRUE
		if("Click-Stat-Atom")
			handle_stat_atom_click(payload)
			return TRUE

/client/proc/handle_statpanel_click(list/payload)
	if(!islist(payload) || !mob)
		return
	var/atom/target = stat_panel_atoms[payload["ref"]]
	if(!istype(target) || QDELETED(target))
		return
	var/turf/T = get_turf(target)
	if(!T || !mob.listed_turf || T != mob.listed_turf || !mob.TurfAdjacent(T))
		return
	var/list/params_list = list()
	switch(payload["button"])
		if("middle")
			params_list["middle"] = "1"
		if("right")
			params_list["right"] = "1"
		else
			params_list["left"] = "1"
	if(payload["shift"])
		params_list["shift"] = "1"
	if(payload["ctrl"])
		params_list["ctrl"] = "1"
	if(payload["alt"])
		params_list["alt"] = "1"
	mob.ClickOn(target, list2params(params_list))

/client/proc/handle_stat_atom_click(list/payload)
	if(!islist(payload) || !mob)
		return
	var/atom/target = stat_panel_atoms[payload["ref"]]
	if(!istype(target) || QDELETED(target))
		return
	target.Click()
	SSstatpanels.immediate_send_stat_data(src)

/client/verb/fix_stat_panel()
	set name = "Fix stat panel"
	set category = "Special Verbs"
	stat_panel?.reinitialize()
