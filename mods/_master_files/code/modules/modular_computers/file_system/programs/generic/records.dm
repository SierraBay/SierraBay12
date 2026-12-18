/datum/nano_module/program/records/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/records/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosCrewRecords", name)
		ui.open()

/datum/nano_module/program/records/tgui_data(mob/user)
	var/list/data = get_ntos_header_data(user)
	var/list/user_access = get_record_access(user)

	data["message"] = message
	data["has_printer"] = !!program?.computer?.get_component(PART_PRINTER)

	if(active_record)
		data["pic_edit"] = check_access(user, access_employment_records) || check_access(user, access_security_records)
		data["photo_front"] = isicon(active_record.photo_front) ? tgui_single_frame_icon_base64(active_record.photo_front, "record_front_[active_record.uid]") : null
		data["photo_side"] = isicon(active_record.photo_side) ? tgui_single_frame_icon_base64(active_record.photo_side, "record_side_[active_record.uid]") : null
		data += active_record.generate_nano_data(user_access)
	else
		var/list/all_records = list()
		for(var/datum/computer_file/report/crew_record/R in GLOB.all_crew_records)
			all_records += list(list(
				"name" = html_decode(R.get_name()),
				"rank" = html_decode(R.get_job()),
				"milrank" = html_decode(R.get_rank()),
				"id" = R.uid,
			))
		data["uid"] = null
		data["pic_edit"] = FALSE
		data["photo_front"] = null
		data["photo_side"] = null
		data["fields"] = list()
		data["can_view_violations"] = FALSE
		data["violations"] = list()
		data["all_records"] = all_records
		data["creation"] = check_access(user, access_employment_records)
		data["dnasearch"] = check_access(user, access_medical_records) || check_access(user, access_forensics_lockers)
		data["fingersearch"] = check_access(user, access_security_records)

	return data

/datum/nano_module/program/records/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE

	var/mob/user = ui.user
	switch(action)
		if("clear_active")
			active_record = null
			return TRUE
		if("clear_message")
			message = null
			return TRUE
		if("set_active")
			var/id = text2num(params["id"])
			if(isnull(id))
				return TRUE
			for(var/datum/computer_file/report/crew_record/R in GLOB.all_crew_records)
				if(R.uid == id)
					active_record = R
					break
			return TRUE
		if("new_record")
			if(!check_access(user, access_employment_records))
				to_chat(user, SPAN_NOTICE("\The [nano_host()] flashes an \"Access Denied\" warning."))
				return TRUE
			active_record = new /datum/computer_file/report/crew_record()
			GLOB.all_crew_records.Add(active_record)
			return TRUE
		if("print_active")
			if(!active_record)
				return TRUE
			print_text(record_to_html(active_record, get_record_access(user)), user)
			return TRUE
		if("search")
			var/field_name = params["field"]
			var/allowed = (field_name == "Name")
			if(field_name == "DNA")
				allowed = check_access(user, access_medical_records) || check_access(user, access_forensics_lockers)
			else if(field_name == "Fingerprint")
				allowed = check_access(user, access_security_records)
			if(!allowed)
				return TRUE

			var/query = params["query"]
			if(isnull(query))
				query = tgui_input_text(user, "Enter the value to search for:", "Record Search", max_length = MAX_MESSAGE_LEN, encode = FALSE)
			else
				query = sanitize(query, encode = FALSE)
			if(!query)
				return TRUE

			var/lower_query = lowertext(query)
			for(var/datum/computer_file/report/crew_record/R in GLOB.all_crew_records)
				var/datum/report_field/field = R.field_from_name(field_name)
				if(field && findtext(lowertext(html_decode(field.get_value())), lower_query))
					active_record = R
					return TRUE
			message = "Unable to find record containing '[query]'"
			return TRUE

	var/datum/computer_file/report/crew_record/R = active_record
	if(!istype(R))
		return TRUE

	switch(action)
		if("edit_photo_front")
			if(!(check_access(user, access_employment_records) || check_access(user, access_security_records)))
				to_chat(user, SPAN_NOTICE("\The [nano_host()] flashes an \"Access Denied\" warning."))
				return TRUE
			var/photo = get_photo(user)
			if(photo && active_record)
				active_record.photo_front = photo
			return TRUE
		if("edit_photo_side")
			if(!(check_access(user, access_employment_records) || check_access(user, access_security_records)))
				to_chat(user, SPAN_NOTICE("\The [nano_host()] flashes an \"Access Denied\" warning."))
				return TRUE
			var/photo = get_photo(user)
			if(photo && active_record)
				active_record.photo_side = photo
			return TRUE
		if("edit_field")
			var/field_id = text2num(params["id"])
			if(!isnull(field_id))
				edit_field(user, field_id)
			return TRUE

/datum/nano_module/program/records/get_photo(mob/user)
	if(istype(user.get_active_hand(), /obj/item/photo))
		var/obj/item/photo/photo = user.get_active_hand()
		return photo.img
	if(istype(user, /mob/living/silicon))
		var/mob/living/silicon/tempAI = user
		var/obj/item/photo/selection = tempAI.GetPicture()
		if(selection)
			return selection.img
