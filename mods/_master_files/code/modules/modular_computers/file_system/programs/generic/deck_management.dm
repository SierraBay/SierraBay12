#define DECK_HOME 1
#define DECK_ALL_MISSIONS 2
#define DECK_MISSION_DETAILS 3
#define DECK_REPORT_EDIT 4

/datum/nano_module/program/deck_management/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/deck_management/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosDeckManagement", name)
		ui.open()

/datum/nano_module/program/deck_management/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/logs = SSshuttle.shuttle_logs

	data["default_access"] = !!get_default_access(user)
	data["shuttles"] = list()
	data["shuttle_access"] = FALSE
	data["shuttle_name"] = null
	data["mission_data"] = null
	data["queued_data"] = list()
	data["flight_plan"] = null
	data["crew"] = null
	data["other_reports"] = list()
	data["report_data"] = null
	data["view_only"] = FALSE

	// Validate current state and fall back cleanly instead of returning empty data.
	if(prog_state == DECK_REPORT_EDIT && (!ensure_valid_mission() || !istype(selected_report)))
		selected_report = null
		if(ensure_valid_mission())
			prog_state = DECK_MISSION_DETAILS
	if(prog_state == DECK_MISSION_DETAILS && !ensure_valid_mission())
		if(ensure_valid_shuttle())
			prog_state = DECK_ALL_MISSIONS
	if(prog_state == DECK_ALL_MISSIONS && !ensure_valid_shuttle())
		prog_state = DECK_HOME

	data["prog_state"] = prog_state

	switch(prog_state)
		if(DECK_HOME)
			var/list/shuttles = list()
			for(var/datum/shuttle/shuttle in logs)
				var/list/shuttle_data = list()
				shuttle_data["name"] = shuttle.name
				shuttle_data["access"] = !!get_shuttle_access(user, shuttle)
				var/datum/shuttle_log/log = logs[shuttle]
				if(log?.current_mission)
					shuttle_data["mission"] = TRUE
					shuttle_data["mission_name"] = log.current_mission.name
					shuttle_data["mission_ID"] = log.current_mission.ID
					var/datum/computer_file/report/flight_plan/plan = log.current_mission.flight_plan
					shuttle_data["flight_plan"] = !!plan
					switch(log.current_mission.stage)
						if(SHUTTLE_MISSION_PLANNED)
							shuttle_data["status"] = "Mission Preparing."
							shuttle_data["departure"] = plan ? "[plan.planned_depart.get_value()] (PLANNED)" : "N/A"
						if(SHUTTLE_MISSION_STARTED)
							shuttle_data["status"] = "Mission Underway."
							shuttle_data["departure"] = log.current_mission.depart_time || "N/A"
						else
							shuttle_data["status"] = "Unknown."
							shuttle_data["departure"] = "N/A"
				else
					shuttle_data["mission"] = FALSE
					shuttle_data["flight_plan"] = FALSE
				shuttles += list(shuttle_data)
			data["shuttles"] = shuttles

		if(DECK_ALL_MISSIONS)
			data["shuttle_access"] = !!get_shuttle_access(user, selected_shuttle)
			data["shuttle_name"] = selected_shuttle.name
			var/datum/shuttle_log/log = logs[selected_shuttle]
			var/list/missions = list()
			for(var/datum/shuttle_mission/M in log.missions)
				missions += list(generate_mission_data(M))
			data["mission_data"] = missions
			var/list/queued_missions = list()
			for(var/datum/shuttle_mission/M in log.queued_missions)
				queued_missions += list(generate_mission_data(M))
			data["queued_data"] = queued_missions

		if(DECK_MISSION_DETAILS)
			data["shuttle_access"] = !!get_shuttle_access(user, selected_shuttle)
			data["shuttle_name"] = selected_shuttle.name
			data["mission_data"] = generate_mission_data(selected_mission)
			if(selected_mission.flight_plan)
				data["flight_plan"] = selected_mission.flight_plan.generate_nano_data()
				data["crew"] = selected_mission.flight_plan.manifest.get_value()
			if(!(selected_mission.stage in list(SHUTTLE_MISSION_PLANNED, SHUTTLE_MISSION_QUEUED)))
				var/list/other_reports = list()
				var/list/user_access = get_access(user)
				for(var/i in 1 to length(report_prototypes))
					var/datum/computer_file/report/recipient/shuttle/report = report_prototypes[i]
					var/list/L = list()
					L["name"] = report.display_name()
					L["index"] = i
					L["exists"] = !!(locate(report.type) in selected_mission.other_reports)
					L["access_edit"] = !!report.verify_access_edit(user_access)
					other_reports += list(L)
				data["other_reports"] = other_reports

		if(DECK_REPORT_EDIT)
			data["report_data"] = selected_report.generate_nano_data(get_access(user))
			data["shuttle_name"] = selected_shuttle.name
			data["mission_data"] = generate_mission_data(selected_mission)
			data["view_only"] = !!can_view_only

	return data

/datum/nano_module/program/deck_management/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE

	var/mob/user = ui.user
	if(!get_default_access(user))
		return TRUE // No program access if you don't have the right access.

	if(text2num(params["warning"])) // Gives the user a chance to avoid losing unsaved reports.
		if(tgui_alert(user, "Are you sure you want to do this? Data may be lost.", "Unsaved Changes", list("Yes", "No")) != "Yes")
			return TRUE

	switch(action)
		if("details")
			var/shuttle_name = params["shuttle"]
			var/mission_ID = text2num(params["mission"])
			if(!isnull(mission_ID) && set_shuttle(user, shuttle_name, 0) && set_mission(mission_ID))
				if(selected_report)
					QDEL_NULL(selected_report)
				prog_state = DECK_MISSION_DETAILS
			return TRUE

		if("history")
			var/shuttle_name = params["shuttle"]
			if(set_shuttle(user, shuttle_name, 0))
				selected_mission = null
				if(selected_report)
					QDEL_NULL(selected_report)
				prog_state = DECK_ALL_MISSIONS
			return TRUE

		if("new_mission")
			var/shuttle_name = params["shuttle"]
			if(!set_shuttle(user, shuttle_name, 1))
				return TRUE
			var/input = tgui_input_text(user, "Mission Name:", "Mission Creation", max_length = 50)
			if(!input)
				return TRUE
			var/clean_name = sanitize(input, 50)
			if(!clean_name)
				return TRUE
			var/datum/shuttle_log/my_log = SSshuttle.shuttle_logs[selected_shuttle]
			selected_mission = my_log.create_mission(clean_name)
			prog_state = DECK_MISSION_DETAILS
			return TRUE

		if("modify")
			var/shuttle_name = params["shuttle"]
			var/mission_ID = text2num(params["mission"])
			var/function = params["modify"]
			if(isnull(mission_ID) || !set_shuttle(user, shuttle_name, 1) || !set_mission(mission_ID))
				return TRUE
			var/datum/shuttle_log/my_log = SSshuttle.shuttle_logs[selected_shuttle]
			switch(function)
				if("rename")
					var/input = tgui_input_text(user, "Mission Name:", "Rename Mission", default = selected_mission.name, max_length = 50)
					if(!input)
						return TRUE
					var/clean_name = sanitize(input, 50)
					if(clean_name)
						my_log.rename_mission(selected_mission, clean_name)
				if("delete")
					if(selected_mission in my_log.queued_missions)
						my_log.delete_mission(selected_mission)
						selected_mission = null
						prog_state = DECK_ALL_MISSIONS
				if("move_up")
					my_log.move_in_queue(selected_mission, 1)
				if("move_down")
					my_log.move_in_queue(selected_mission, -1)
			return TRUE

		if("report")
			var/shuttle_name = params["shuttle"]
			var/mission_ID = text2num(params["mission"])
			if(isnull(mission_ID) || !set_shuttle(user, shuttle_name, 0) || !set_mission(mission_ID))
				return TRUE
			can_view_only = !!text2num(params["view"])
			if(text2num(params["flight_plan"]))
				if(!can_view_only && !get_shuttle_access(user, selected_shuttle))
					return TRUE
				if(selected_report)
					QDEL_NULL(selected_report)
				prog_state = DECK_REPORT_EDIT
				if(selected_mission.flight_plan)
					selected_report = selected_mission.flight_plan.clone() // Buffer changes until submitted.
				else
					selected_report = new /datum/computer_file/report/flight_plan
					selected_report.set_access(null, selected_shuttle.logging_access, override = 0)
			else
				if(selected_mission.stage in list(SHUTTLE_MISSION_PLANNED, SHUTTLE_MISSION_QUEUED))
					return TRUE // Hold your horses until the mission is started on these reports.
				var/index = text2num(params["index"])
				if(!index)
					return TRUE
				var/datum/computer_file/report/prototype = LAZYACCESS(report_prototypes, index)
				if(!prototype)
					return TRUE
				if(!can_view_only && !prototype.verify_access_edit(get_access(user)))
					return TRUE
				if(selected_report)
					QDEL_NULL(selected_report)
				prog_state = DECK_REPORT_EDIT
				var/datum/computer_file/report/old_report = locate(prototype.type) in selected_mission.other_reports
				if(old_report)
					selected_report = old_report.clone()
				else
					var/datum/computer_file/report/recipient/shuttle/new_report = prototype.clone()
					new_report.shuttle.set_value(selected_shuttle.name)
					new_report.mission.set_value(selected_mission.name)
					selected_report = new_report
			return TRUE

		if("home")
			selected_shuttle = null
			selected_mission = null
			if(selected_report)
				QDEL_NULL(selected_report)
			prog_state = DECK_HOME
			return TRUE

		if("edit")
			if(!ensure_valid_mission() || !selected_report || can_view_only)
				return TRUE
			var/field_ID = text2num(params["ID"])
			if(isnull(field_ID))
				field_ID = text2num(params["id"])
			if(isnull(field_ID))
				return TRUE
			var/datum/report_field/field = selected_report.field_from_ID(field_ID)
			if(!field || !field.can_edit || !field.verify_access_edit(get_access(user)))
				return TRUE
			field.ask_value(user) // Handles the remaining IO.
			return TRUE

		if("submit")
			if(!ensure_valid_mission() || !selected_report || can_view_only)
				return TRUE
			if(!selected_report.verify_access_edit(get_access(user)))
				return TRUE
			var/datum/shuttle_log/my_log = SSshuttle.shuttle_logs[selected_shuttle]
			if(my_log.submit_report(selected_mission, selected_report, user))
				selected_report = null
				prog_state = DECK_MISSION_DETAILS
			return TRUE

		if("discard")
			if(!ensure_valid_mission() || !selected_report)
				return TRUE
			QDEL_NULL(selected_report)
			prog_state = DECK_MISSION_DETAILS
			return TRUE

		if("summon_crew")
			var/shuttle_name = params["shuttle"]
			var/mission_ID = text2num(params["mission"])
			if(isnull(mission_ID) || !set_shuttle(user, shuttle_name, 1) || !set_mission(mission_ID))
				return TRUE
			if(!selected_mission.flight_plan)
				return TRUE
			var/crew = selected_mission.flight_plan.manifest.get_value(in_line = 1)
			var/time = selected_mission.flight_plan.planned_depart.get_value()
			if(!crew || !time)
				to_chat(user, SPAN_WARNING("Please fill in the crew manifest and departure time first."))
				return TRUE
			var/place = selected_shuttle.name
			var/choice = tgui_alert(user, "Would you like to choose a custom gathering point, or just use [place]?", "Announcement Creation", list("Default", "Custom"))
			if(!choice)
				return TRUE
			if(choice == "Custom")
				var/list/areas = area_repository.get_areas_by_name()
				var/area/A = tgui_input_list(user, "Pick a custom location from the list.", "Announcement Creation", areas)
				if(A)
					place = A
			if(tgui_alert(user, "This will make a radio announcement summoning all mission crew to the [place]. Are you sure you want to do this?", "Confirm Announcement", list("Yes", "No")) != "Yes")
				return TRUE
			var/datum/shuttle_log/my_log = SSshuttle.shuttle_logs[selected_shuttle]
			if(world.time - my_log.last_spam >= 1 MINUTE) // Slow down with that spam button
				GLOB.global_announcer.autosay("The [selected_shuttle.name] is planning to depart on a mission promptly at [time]. The following crew members are to make their way to \the [place] immediately: [crew].", "Hangar Announcement System")
				my_log.last_spam = world.time
			else
				to_chat(user, SPAN_WARNING("It's too soon after the previous announcement!"))
			return TRUE

		if("email_crew")
			var/shuttle_name = params["shuttle"]
			var/mission_ID = text2num(params["mission"])
			if(isnull(mission_ID) || !set_shuttle(user, shuttle_name, 1) || !set_mission(mission_ID))
				return TRUE
			if(!selected_mission.flight_plan)
				return TRUE
			var/datum/report_field/people/manifest = selected_mission.flight_plan.manifest
			if(!manifest.get_value())
				return TRUE
			manifest.send_email(user)
			return TRUE

	return FALSE

#undef DECK_HOME
#undef DECK_ALL_MISSIONS
#undef DECK_MISSION_DETAILS
#undef DECK_REPORT_EDIT
