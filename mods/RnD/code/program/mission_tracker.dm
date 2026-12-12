/datum/computer_file/program/rnd_mission_tracker
	filename = "rnd_missions"
	filedesc = "R&D Mission Tracker"
	extended_desc = "Shows active corporate contracts from derelict exploration missions."
	program_icon_state = "generic"
	program_key_state = "generic_key"
	program_menu_icon = "clipboard"
	size = 4
	usage_flags = PROGRAM_ALL
	category = PROG_UTIL
	available_on_ntnet = TRUE
	requires_ntnet = FALSE
	required_access = access_research
	nanomodule_path = /datum/nano_module/program/rnd_mission_tracker

/datum/nano_module/program/rnd_mission_tracker
	name = "R&D Mission Tracker"

/datum/nano_module/program/rnd_mission_tracker/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/rnd_mission_tracker/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosRndMissionTracker", name)
		ui.open()

/datum/nano_module/program/rnd_mission_tracker/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/list/mission_list = list()

	if(LAZYLEN(derelict_missions_list))
		for(var/datum/derelict_mission/M as anything in derelict_missions_list)
			var/list/obj_list = list()
			for(var/datum/derelict_mission_objective/O as anything in M.objectives)
				obj_list += list(list(
					"description" = O.description,
					"status" = O.get_status_text(),
					"completed" = !!O.completed,
				))
			var/status_text = "Доступен"
			if(M.state == RND_MISSION_STATE_REWARDED)
				status_text = "Выполнен"
			mission_list += list(list(
				"title" = M.title,
				"corp_name" = get_rnd_mission_corporation_name(M.corporation_id),
				"site_name" = M.away_site_name,
				"mission_type" = M.mission_type == DERELICT_MISSION_COMPLEX ? "Сложный" : "Простой",
				"status" = status_text,
				"state" = M.state,
				"objectives" = obj_list,
			))

	data["missions"] = mission_list
	data["has_missions"] = length(mission_list) > 0
	return data

/datum/nano_module/program/rnd_mission_tracker/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE

	switch(action)
		if("print_missions")
			if(!program?.computer)
				return FALSE
			print_missions(ui.user)
			return TRUE

	return FALSE

/datum/nano_module/program/rnd_mission_tracker/proc/print_missions(mob/user)
	var/turf/target_turf = get_turf(program.computer.nano_host())
	if(!target_turf)
		return FALSE

	var/dat = "<h3>R&D Mission Tracker</h3><hr>"
	dat += "<b>Дата:</b> [stationtime2text()]<br><hr>"
	if(LAZYLEN(derelict_missions_list))
		for(var/datum/derelict_mission/M as anything in derelict_missions_list)
			var/status = (M.state == RND_MISSION_STATE_REWARDED) ? "Выполнен" : "Активен"
			dat += "<b>[M.title]</b> ([get_rnd_mission_corporation_name(M.corporation_id)])<br>"
			dat += "&nbsp;Объект: [M.away_site_name] | Статус: [status]<br>"
			for(var/datum/derelict_mission_objective/O as anything in M.objectives)
				dat += "&nbsp;&nbsp;- [O.description]: [O.get_status_text()]<br>"
			dat += "<br>"
	else
		dat += "<i>Нет активных миссий.</i><br>"

	var/obj/item/paper/P = new(target_turf)
	P.SetName("R&D Mission Report")
	P.info = dat
	to_chat(user, SPAN_NOTICE("Отчёт по миссиям распечатан."))
	return TRUE
