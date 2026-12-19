/obj/machinery/computer/guestpass/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/computer/guestpass/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "GuestPassTerminal", "Guest Pass Terminal")
		ui.open()

/obj/machinery/computer/guestpass/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list(
		"mode" = mode ? 1 : 0,
		"internal_log" = internal_log,
		"serial" = serial,
		"giv_name" = giv_name,
		"reason" = reason,
		"duration" = duration,
		"giver" = !!giver,
	)

	if(giver)
		var/datum/job/J = giver.job_access_type ? SSjobs.get_by_path(giver.job_access_type) : null
		var/role = giver.rank || giver.assignment || (J ? J.title : null) || "ID"
		data["giver_name"] = giver.registered_name ? "[giver.registered_name] ([role])" : "[role]"
		data["selected_accesses"] = accesses.Copy()

		var/list/regions_map = list()
		for(var/A in giver.access)
			var/datum/access/AD = get_access_by_id(A)
			var/desc = AD ? AD.desc : get_access_desc(A)
			if(!desc)
				continue
			var/reg_id = AD ? AD.region : -1
			var/reg_name = get_region_accesses_name(reg_id) || "Other"
			var/reg_key = "[reg_id]"
			if(!regions_map[reg_key])
				regions_map[reg_key] = list(
					"name" = reg_name,
					"regid" = reg_id,
					"accesses" = list(),
				)
			regions_map[reg_key]["accesses"] += list(list(
				"desc" = desc,
				"ref" = A,
			))

		var/list/access_regions = list()
		for(var/reg_key in regions_map)
			access_regions += list(regions_map[reg_key])
		data["access_regions"] = access_regions
	else
		data["giver_name"] = null
		data["selected_accesses"] = list()
		data["access_regions"] = list()

	return data

/obj/machinery/computer/guestpass/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("mode")
			mode = text2num(params["mode"]) ? 1 : 0
			return TRUE

		if("giv_name")
			var/nam = sanitize(params["value"])
			giv_name = nam ? nam : "NOT SPECIFIED"
			return TRUE

		if("reason")
			var/reas = sanitize(params["value"])
			reason = reas ? reas : "NOT SPECIFIED"
			return TRUE

		if("duration")
			var/dur = params["value"]
			if(istext(dur))
				dur = text2num(dur)
			if(!isnum(dur))
				return FALSE
			duration = clamp(round(dur), 1, 60)
			return TRUE

		if("access")
			var/A = params["access"]
			if(!A)
				return FALSE
			if(A in accesses)
				accesses.Remove(A)
			else if(giver && (A in giver.access))
				accesses.Add(A)
			else
				return FALSE
			return TRUE

		if("grant_all")
			if(!giver)
				return FALSE
			accesses.Cut()
			for(var/A in giver.access)
				if(get_access_desc(A))
					accesses |= A
			return TRUE

		if("clear_all")
			accesses.Cut()
			return TRUE

		if("grant_region", "deny_region")
			if(!giver)
				return FALSE
			var/reg = params["region"]
			if(istext(reg))
				reg = text2num(reg)
			if(!isnum(reg))
				return FALSE
			for(var/A in giver.access)
				var/datum/access/AD = get_access_by_id(A)
				var/a_reg = AD ? AD.region : -1
				var/desc = AD ? AD.desc : get_access_desc(A)
				if(!desc || a_reg != reg)
					continue
				if(action == "grant_region")
					accesses |= A
				else
					accesses -= A
			return TRUE

		if("id")
			if(giver)
				giver.dropInto(loc)
				if(ishuman(usr) && Adjacent(usr))
					usr.put_in_hands(giver)
				giver = null
				accesses.Cut()
				return TRUE
			var/obj/item/I = usr.get_active_hand()
			if(istype(I, /obj/item/card/id) && usr.unEquip(I))
				I.forceMove(src)
				giver = I
				return TRUE
			to_chat(usr, SPAN_WARNING("Hold an ID card in your active hand to insert it."))
			return FALSE

		if("print")
			var/dat = "<h3>Activity log of guest pass terminal #[serial]</h3><br>"
			for(var/entry in internal_log)
				dat += "[entry]<br><hr>"
			var/obj/item/paper/P = new /obj/item/paper(loc)
			P.SetName("activity log")
			P.info = dat
			return TRUE

		if("issue")
			if(!isnull(params["giv_name"]))
				var/nam = sanitize(params["giv_name"])
				giv_name = nam ? nam : "NOT SPECIFIED"
			if(!isnull(params["reason"]))
				var/reas = sanitize(params["reason"])
				reason = reas ? reas : "NOT SPECIFIED"
			if(!isnull(params["duration"]))
				var/dur = params["duration"]
				if(istext(dur))
					dur = text2num(dur)
				if(isnum(dur))
					duration = clamp(round(dur), 1, 60)

			if(!giver)
				to_chat(usr, SPAN_WARNING("Cannot issue pass without issuing ID."))
				return FALSE
			if(!length(accesses))
				to_chat(usr, SPAN_WARNING("Cannot issue pass without at least one granted access permission."))
				return FALSE

			var/number = pad_left(random_id("guestpass_card", 1, 9999), 4, "0")
			var/entry = "\[[stationtime2text()]\] Pass #[number] issued by [giver.registered_name] ([giver.assignment]) to [giv_name]. Reason: [reason]. Granted access to following areas: "
			var/list/access_descriptors = list()
			for(var/A in accesses)
				if(A in giver.access)
					access_descriptors += get_access_desc(A)
			entry += english_list(access_descriptors, and_text = ", ")
			entry += ". Expires at [worldtime2stationtime(world.time + duration MINUTES)]."
			internal_log.Add(entry)

			var/obj/item/card/id/guest/pass = new(loc)
			pass.temp_access = accesses.Copy()
			pass.registered_name = giv_name
			pass.expiration_time = world.time + duration MINUTES
			pass.reason = reason
			pass.SetName("guest pass #[number]")
			pass.assignment = "Guest"
			addtimer(new Callback(pass, TYPE_PROC_REF(/obj/item/card/id/guest, expire)), duration MINUTES, TIMER_UNIQUE)
			playsound(loc, 'sound/machines/ping.ogg', 25, 0)
			return TRUE
