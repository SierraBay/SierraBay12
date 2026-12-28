#define REPORTS_VIEW      1
#define REPORTS_DOWNLOAD  2

/datum/computer_file/program/reports
	filename = "repview"
	filedesc = "Report Editor"
	nanomodule_path = /datum/nano_module/program/reports
	extended_desc = "A general paperwork viewing and editing utility."
	program_icon_state = "word"
	program_key_state = "atmos_key"
	size = 2
	available_on_ntnet = TRUE
	requires_ntnet = FALSE
	usage_flags = PROGRAM_ALL
	category = PROG_OFFICE

/datum/nano_module/program/reports
	name = "Report Editor"

	/// Whether we are in view-only mode.
	var/can_view_only = FALSE
	/// A report being viewed/edited. This is a temporary copy.
	var/datum/computer_file/report/selected_report
	/// The computer file currently open.
	var/datum/computer_file/report/saved_report
	var/prog_state = REPORTS_VIEW

/datum/nano_module/program/reports/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/reports/proc/switch_state(new_state)
	if(prog_state == new_state)
		return
	switch(new_state)
		if(REPORTS_VIEW)
			program.requires_ntnet_feature = null
			program.requires_ntnet = FALSE
			prog_state = REPORTS_VIEW
		if(REPORTS_DOWNLOAD)
			close_report()
			program.requires_ntnet_feature = NTNET_SOFTWAREDOWNLOAD
			program.requires_ntnet = TRUE
			prog_state = REPORTS_DOWNLOAD

/datum/nano_module/program/reports/proc/close_report()
	QDEL_NULL(selected_report)
	saved_report = null

/datum/nano_module/program/reports/proc/save_report(mob/user, save_as)
	if(!program.computer || !program.computer.has_component(PART_HDD))
		to_chat(user, "Unable to find hard drive.")
		return
	selected_report.rename_file()
	if(!program.computer.create_file(selected_report))
		to_chat(user, "Error storing file. Please check your hard drive.")
		return
	saved_report = selected_report
	selected_report = saved_report.clone()
	to_chat(user, "The report has been saved as [saved_report.filename].[saved_report.filetype]")

/datum/nano_module/program/reports/proc/load_report(mob/user)
	if(!program?.computer || !program.computer.has_component(PART_HDD))
		to_chat(user, SPAN_WARNING("Unable to find hard drive."))
		return
	var/list/choices = list()
	for(var/datum/computer_file/report/R in program.computer.get_all_files())
		choices["[R.filename].[R.filetype]"] = R
	if(!length(choices))
		to_chat(user, SPAN_NOTICE("No reports found on hard drive."))
		return
	var/choice = tgui_input_list(user, "Which report would you like to load?", "Loading Report", choices)
	if(!(choice in choices))
		return
	var/datum/computer_file/report/chosen_report = choices[choice]
	var/editing = tgui_alert(user, "Would you like to view or edit the report?", "Loading Report", list("View", "Edit"))
	if(editing == "View")
		if(!chosen_report.verify_access(get_access(user)))
			to_chat(user, SPAN_WARNING("You lack access to view this report."))
			return
		can_view_only = TRUE
	else if(editing == "Edit")
		if(!chosen_report.verify_access_edit(get_access(user)))
			to_chat(user, SPAN_WARNING("You lack access to edit this report."))
			return
		can_view_only = FALSE
	else
		return
	if(selected_report || saved_report)
		close_report()
	saved_report = chosen_report
	selected_report = chosen_report.clone()

/datum/nano_module/program/reports/Topic(href, href_list)
	if(..())
		return TOPIC_HANDLED
	var/mob/user = usr

	if(text2num(href_list["warning"])) //Gives the user a chance to avoid losing unsaved reports.
		if(alert(user, "Are you sure you want to leave this page? Unsubmitted data will be lost.",, "Yes.", "No.") == "No.")
			return TOPIC_HANDLED //If yes, proceed to the actual action instead.

	if(href_list["load"])
		if(selected_report || saved_report)
			close_report()
		load_report(user)
		return TOPIC_HANDLED
	if(href_list["save"])
		. = TOPIC_HANDLED
		if(!selected_report)
			return
		if(!selected_report.verify_access(get_access(user)))
			return
		var/save_as = text2num(href_list["save_as"])
		save_report(user, save_as)
		return
	if(href_list["submit"])
		. = TOPIC_HANDLED
		if(!selected_report)
			return
		if(!selected_report.verify_access_edit(get_access(user)))
			return
		if(selected_report.submit(user))
			to_chat(user, "The [src] has been submitted.")
			if(alert(user, "Would you like to save a copy?","Save Report", "Yes.", "No.") == "Yes.")
				save_report(user)
		return
	if(href_list["discard"])
		. = TOPIC_HANDLED
		if(!selected_report)
			return
		close_report()
		return
	if(href_list["edit"])
		. = TOPIC_HANDLED
		if(!selected_report)
			return
		var/field_ID = text2num(href_list["ID"])
		var/datum/report_field/field = selected_report.field_from_ID(field_ID)
		if(!field || !field.verify_access_edit(get_access(user)))
			return
		field.ask_value(user) //Handles the remaining IO.
		return
	if(href_list["print"])
		. = TOPIC_HANDLED
		if(!selected_report || !selected_report.verify_access(get_access(user)))
			return
		var/with_fields = text2num(href_list["print_mode"])
		var/text = selected_report.generate_pencode(get_access(user), with_fields)
		if(!program.computer.print_paper(text, selected_report.display_name()))
			to_chat(user, "Hardware error: Printer was unable to print the file. It may be out of paper.")
		return
	if(href_list["export"])
		. = TOPIC_HANDLED
		if(!selected_report || !selected_report.verify_access(get_access(user)))
			return
		selected_report.rename_file()
		var/datum/computer_file/data/text/file = new
		file.filename = selected_report.filename
		file.stored_data = selected_report.generate_pencode(get_access(user), no_html = TRUE) //TXT files can't have html; they use pencode only.
		if(!program.computer.create_file(file))
			to_chat(user, "Error storing file. Please check your hard drive.")
		else
			to_chat(user, "The report has been exported as [file.filename].[file.filetype]")
		return

	if(href_list["download"])
		switch_state(REPORTS_DOWNLOAD)
		return TOPIC_HANDLED
	if(href_list["get_report"])
		. = TOPIC_HANDLED
		var/uid = text2num(href_list["report"])
		for(var/datum/computer_file/report/report in ntnet_global.fetch_reports(get_access(user)))
			if(report.uid == uid)
				selected_report = report.clone()
				can_view_only = FALSE
				switch_state(REPORTS_VIEW)
				return
		to_chat(user, "Network error: Selected report could not be downloaded. Check network functionality and credentials.")
		return
	if(href_list["home"])
		switch_state(REPORTS_VIEW)
		return TOPIC_HANDLED

#undef REPORTS_VIEW
#undef REPORTS_DOWNLOAD

#define REPORTS_VIEW      1

#define REPORTS_DOWNLOAD  2

/datum/nano_module/program/reports/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosReportEditor", name)
		ui.open()

/datum/nano_module/program/reports/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	data["prog_state"] = prog_state
	data["view_only"] = !!can_view_only
	data["has_printer"] = !!program?.computer?.has_component(PART_PRINTER)
	data["has_hdd"] = !!program?.computer?.has_component(PART_HDD)
	data["report_data"] = null
	data["reports"] = list()

	switch(prog_state)
		if(REPORTS_VIEW)
			if(selected_report)
				data["report_data"] = selected_report.generate_nano_data(get_access(user))
		if(REPORTS_DOWNLOAD)
			var/list/report_list = list()
			if(ntnet_global)
				for(var/datum/computer_file/report/report in ntnet_global.fetch_reports(get_access(user)))
					report_list += list(list(
						"name" = report.display_name(),
						"uid" = report.uid,
					))
			data["reports"] = report_list

	return data

/datum/nano_module/program/reports/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE

	if(!program?.computer)
		return TRUE

	var/mob/user = ui.user

	if(text2num(params["warning"])) // Gives the user a chance to avoid losing unsaved reports.
		if(tgui_alert(user, "Are you sure you want to leave this page? Unsubmitted data will be lost.", "Unsaved Changes", list("Yes", "No")) != "Yes")
			return TRUE // If yes, proceed to the actual action instead.

	switch(action)
		if("load")
			load_report(user)
			return TRUE

		if("save")
			if(!selected_report || can_view_only)
				return TRUE
			if(!selected_report.verify_access(get_access(user)))
				return TRUE
			var/save_as = text2num(params["save_as"])
			save_report(user, save_as)
			return TRUE

		if("submit")
			if(!selected_report || can_view_only)
				return TRUE
			if(!selected_report.verify_access_edit(get_access(user)))
				return TRUE
			if(selected_report.submit(user))
				to_chat(user, SPAN_NOTICE("The [src] has been submitted."))
				if(tgui_alert(user, "Would you like to save a copy?", "Save Report", list("Yes", "No")) == "Yes")
					save_report(user)
			return TRUE

		if("discard")
			if(!selected_report)
				return TRUE
			close_report()
			return TRUE

		if("edit")
			if(!selected_report || can_view_only)
				return TRUE
			var/field_ID = text2num(params["ID"])
			if(isnull(field_ID))
				field_ID = text2num(params["id"])
			if(isnull(field_ID))
				return TRUE
			var/datum/report_field/field = selected_report.field_from_ID(field_ID)
			if(!field || !field.can_edit || !field.verify_access_edit(get_access(user)))
				return TRUE
			field.ask_value(user)
			return TRUE

		if("print")
			if(!selected_report || !selected_report.verify_access(get_access(user)))
				return TRUE
			if(!program.computer.has_component(PART_PRINTER))
				return TRUE
			var/with_fields = text2num(params["print_mode"])
			var/text = selected_report.generate_pencode(get_access(user), with_fields)
			if(!program.computer.print_paper(text, selected_report.display_name()))
				to_chat(user, SPAN_WARNING("Hardware error: Printer was unable to print the file. It may be out of paper."))
			return TRUE

		if("export")
			if(!selected_report || !selected_report.verify_access(get_access(user)))
				return TRUE
			if(!program.computer.has_component(PART_HDD))
				to_chat(user, SPAN_WARNING("Unable to find hard drive."))
				return TRUE
			selected_report.rename_file()
			var/datum/computer_file/data/text/file = new
			file.filename = selected_report.filename
			file.stored_data = selected_report.generate_pencode(get_access(user), no_html = TRUE) // TXT files can't have html; they use pencode only.
			if(!program.computer.create_file(file))
				to_chat(user, SPAN_WARNING("Error storing file. Please check your hard drive."))
			else
				to_chat(user, SPAN_NOTICE("The report has been exported as [file.filename].[file.filetype]"))
			return TRUE

		if("download")
			switch_state(REPORTS_DOWNLOAD)
			return TRUE

		if("get_report")
			var/uid = text2num(params["report"])
			if(isnull(uid))
				return TRUE
			if(ntnet_global)
				for(var/datum/computer_file/report/report in ntnet_global.fetch_reports(get_access(user)))
					if(report.uid == uid)
						selected_report = report.clone()
						can_view_only = FALSE
						switch_state(REPORTS_VIEW)
						return TRUE
			to_chat(user, SPAN_WARNING("Network error: Selected report could not be downloaded. Check network functionality and credentials."))
			return TRUE

		if("home")
			switch_state(REPORTS_VIEW)
			return TRUE

	return FALSE

#undef REPORTS_VIEW

#undef REPORTS_DOWNLOAD
