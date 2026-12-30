/obj/machinery/uniform_vendor/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/uniform_vendor/interact(mob/user)
	tgui_interact(user)

/obj/machinery/uniform_vendor
	var/tgui_uniform_key

/obj/machinery/uniform_vendor/tgui_interact(mob/user, datum/tgui/ui)
	var/key = ID ? "[ID.military_rank]|[ID.military_branch]|[ID.job_access_type]" : null
	if(key != tgui_uniform_key)
		tgui_uniform_key = key
		update_tgui_static_data_for_all_viewers()
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "UniformVendor", "Uniform Dispenser")
		ui.open()

/obj/machinery/uniform_vendor/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	data["has_id"] = !!ID
	data["id_info"] = ID ? "[ID.registered_name], [ID.military_rank], [ID.military_branch]" : null
	data["selected"] = selected_outfit
	data["issued"] = ID ? (issued_items[user_id()] || list()) : list()
	return data

/obj/machinery/uniform_vendor/tgui_static_data(mob/user)
	var/list/data = list()

	var/list/categories = list()
	if(ID)
		var/datum/job/job = SSjobs.get_by_path(ID.job_access_type)
		if(job)
			uniforms = find_uniforms(ID.military_rank, ID.military_branch, job.department_flag)
		else
			uniforms = null

		if(islist(uniforms))
			for(var/category_name in uniforms)
				var/list/uniform = uniforms[category_name]
				var/list/items_list = list()
				for(var/piece in uniform)
					if(!piece)
						continue
					var/obj/item/clothing/C = piece
					items_list += list(list(
						"name" = sanitizeSafe(initial(C.name), encode = 0),
						"path" = "[piece]",
						"icon" = tgui_item_icon_base64(piece),
					))
				categories += list(list(
					"name" = category_name,
					"items" = items_list,
				))

	data["categories"] = categories
	return data

/obj/machinery/uniform_vendor/proc/find_uniform_piece_by_path(path_text)
	if(!istext(path_text) || !islist(uniforms))
		return null
	for(var/category_name in uniforms)
		var/list/uniform = uniforms[category_name]
		for(var/piece in uniform)
			if(ispath(piece) && "[piece]" == path_text)
				return piece
	return null

/obj/machinery/uniform_vendor/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("id")
			if(ID)
				if(!issilicon(usr))
					usr.put_in_hands(ID)
				else
					ID.dropInto(loc)
				ID = null
				uniforms = list()
				selected_outfit.Cut()
				return TRUE
			var/obj/item/card/id/I = usr.get_active_hand()
			if(istype(I) && usr.unEquip(I, src))
				ID = I
				return TRUE
			to_chat(usr, SPAN_WARNING("Hold an ID card in your active hand to insert it."))
			return FALSE
		if("get_all")
			if(!ID || !islist(uniforms))
				return FALSE
			var/category_name = params["category"]
			if(!(category_name in uniforms))
				return FALSE
			var/list/addition = uniforms[category_name]
			for(var/piece in addition)
				if(piece && can_issue(piece))
					selected_outfit |= piece
			return TRUE
		if("toggle_piece")
			if(!ID)
				return FALSE
			var/piece = find_uniform_piece_by_path(params["path"])
			if(!piece)
				return FALSE
			if(piece in selected_outfit)
				selected_outfit -= piece
			else if(can_issue(piece))
				selected_outfit |= piece
			else
				return FALSE
			return TRUE
		if("clear")
			selected_outfit.Cut()
			return TRUE
		if("vend")
			if(!ID || !length(selected_outfit))
				return FALSE
			flick("uniform-vend", src)
			spawn_uniform(selected_outfit)
			selected_outfit.Cut()
			return TRUE
