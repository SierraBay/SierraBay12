/obj/item/card/id/syndicate
	assignment = "Agent"
	origin_tech = list(TECH_ESOTERIC = 3)
	var/electronic_warfare = 1
	var/mob/registered_user = null
	color = COLOR_GRAY40
	detail_color = COLOR_NT_RED

/obj/item/card/id/syndicate/New(mob/user as mob)
	..()
	access = syndicate_access.Copy()

/obj/item/card/id/syndicate/station_access/New()
	..() // Same as the normal Syndicate id, only already has all station access
	access |= get_all_station_access()

/obj/item/card/id/syndicate/Destroy()
	unset_registered_user(registered_user)
	return ..()

/obj/item/card/id/syndicate/prevent_tracking()
	return electronic_warfare

/obj/item/card/id/syndicate/use_after(atom/O, mob/living/user, click_parameters)
	if(istype(O, /obj/item/card/id))
		var/obj/item/card/id/I = O
		access |= I.access
		if(player_is_antag(user.mind))
			to_chat(user, SPAN_NOTICE("The microscanner activates as you pass it over the ID, copying its access."))
		return TRUE

/obj/item/card/id/syndicate/attack_self(mob/user as mob)
	// We use the fact that registered_name is not unset should the owner be vaporized, to ensure the id doesn't magically become unlocked.
	if(!registered_user && register_user(user))
		to_chat(user, SPAN_NOTICE("The microscanner marks you as its owner, preventing others from accessing its internals."))
	if(registered_user == user)
// [SIERRA-EDIT] - Use TGUI alert and TGUI interface for Syndicate ID card
		switch(tgui_alert(user, "Would you like edit the ID, or show it?", "Show or Edit?", list("Edit", "Show")))
			if("Edit")
				tgui_interact(user)
			if("Show")
				..()
// [/SIERRA-EDIT]
	else
		..()

// [SIERRA-EDIT] - Replace NanoUI backend with TGUI backend
/obj/item/card/id/syndicate/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/item/card/id/syndicate/tgui_state(mob/user)
	return GLOB.tgui_inventory_state

/obj/item/card/id/syndicate/tgui_status(mob/user, datum/tgui_state/state)
	if(user != registered_user)
		return STATUS_CLOSE
	return ..()

/obj/item/card/id/syndicate/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "AgentIdCard", "Agent ID Card")
		ui.open()

/obj/item/card/id/syndicate/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/entries = list(
		list("name" = "Age", "value" = "[age]"),
		list("name" = "Prefix", "value" = formal_name_prefix ? html_decode(formal_name_prefix) : ""),
		list("name" = "Suffix", "value" = formal_name_suffix ? html_decode(formal_name_suffix) : ""),
		list("name" = "Appearance", "value" = "Set"),
		list("name" = "Assignment", "value" = assignment ? html_decode(assignment) : ""),
	)
	if(GLOB.using_map.flags & MAP_HAS_BRANCH)
		entries += list(list("name" = "Branch", "value" = military_branch ? military_branch.name : "N/A"))
	if(military_branch && (GLOB.using_map.flags & MAP_HAS_RANK))
		entries += list(list("name" = "Rank", "value" = military_rank ? military_rank.name : "N/A"))
	entries += list(
		list("name" = "Blood Type", "value" = blood_type ? html_decode(blood_type) : ""),
		list("name" = "DNA Hash", "value" = dna_hash ? html_decode(dna_hash) : ""),
		list("name" = "Fingerprint Hash", "value" = fingerprint_hash ? html_decode(fingerprint_hash) : ""),
		list("name" = "Name", "value" = registered_name ? html_decode(registered_name) : ""),
		list("name" = "Photo", "value" = "Update"),
		list("name" = "Sex", "value" = sex ? html_decode(sex) : ""),
		list("name" = "Factory Reset", "value" = "Use With Care"),
	)
	return list(
		"electronic_warfare" = !!electronic_warfare,
		"entries" = entries,
	)

/obj/item/card/id/syndicate/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/mob/user = ui.user
	switch(action)
		if("electronic_warfare")
			var/val = params["value"]
			if(!isnum(val))
				return FALSE
			electronic_warfare = val ? 1 : 0
			to_chat(user, SPAN_NOTICE("Electronic warfare [electronic_warfare ? "enabled" : "disabled"]."))
			return TRUE
		if("set")
			var/entry = params["entry"]
			if(!istext(entry))
				return FALSE
			switch(entry)
				if("Age")
					var/new_age = tgui_input_number(user, "What age would you like to put on this card?", "Agent Card Age", age, 200, 0)
					if(!isnull(new_age) && tgui_status(user, state) == STATUS_INTERACTIVE)
						age = new_age < 0 ? initial(age) : round(new_age)
						to_chat(user, SPAN_NOTICE("Age has been set to '[age]'."))
						return TRUE
				if("Prefix")
					var/new_prefix = tgui_input_text(user, "What title prefix would you like to put on this card?", "Agent Card Prefix", formal_name_prefix ? html_decode(formal_name_prefix) : "", MAX_NAME_LEN, encode = FALSE)
					if(!isnull(new_prefix) && tgui_status(user, state) == STATUS_INTERACTIVE)
						formal_name_prefix = sanitizeSafe(new_prefix, MAX_NAME_LEN)
						to_chat(user, SPAN_NOTICE("Title prefix has been set to '[formal_name_prefix]'."))
						return TRUE
				if("Suffix")
					var/new_suffix = tgui_input_text(user, "What title suffix would you like to put on this card?", "Agent Card Suffix", formal_name_suffix ? html_decode(formal_name_suffix) : "", MAX_NAME_LEN, encode = FALSE)
					if(!isnull(new_suffix) && tgui_status(user, state) == STATUS_INTERACTIVE)
						formal_name_suffix = sanitizeSafe(new_suffix, MAX_NAME_LEN)
						to_chat(user, SPAN_NOTICE("Title suffix has been set to '[formal_name_suffix]'."))
						return TRUE
				if("Appearance")
					var/list/states = id_card_states()
					var/datum/card_state/choice = tgui_input_list(user, "Select the appearance for this card.", "Agent Card Appearance", states)
					if(istype(choice) && tgui_status(user, state) == STATUS_INTERACTIVE)
						src.icon_state = choice.icon_state
						src.item_state = choice.item_state
						src.color = choice.color
						src.detail_color = choice.detail_color
						src.extra_details = choice.extra_details
						update_icon()
						to_chat(user, SPAN_NOTICE("Appearance changed to [choice]."))
						return TRUE
				if("Assignment")
					var/new_job = tgui_input_text(user, "What assignment would you like to put on this card?\nChanging assignment will not grant or remove any access levels.", "Agent Card Assignment", assignment ? html_decode(assignment) : "", MAX_NAME_LEN, encode = FALSE)
					if(!isnull(new_job) && tgui_status(user, state) == STATUS_INTERACTIVE)
						src.assignment = sanitize(new_job)
						to_chat(user, SPAN_NOTICE("Occupation changed to '[assignment]'."))
						return TRUE
				if("Blood Type")
					var/default = blood_type
					if(default == initial(blood_type) && ishuman(user))
						var/mob/living/carbon/human/H = user
						if(H.dna)
							default = H.dna.b_type
					var/new_blood_type = tgui_input_text(user, "What blood type would you like to be written on this card?", "Agent Card Blood Type", default ? html_decode(default) : "", MAX_NAME_LEN, encode = FALSE)
					if(!isnull(new_blood_type) && tgui_status(user, state) == STATUS_INTERACTIVE)
						src.blood_type = sanitize(new_blood_type)
						to_chat(user, SPAN_NOTICE("Blood type changed to '[blood_type]'."))
						return TRUE
				if("DNA Hash")
					var/default = dna_hash
					if(default == initial(dna_hash) && ishuman(user))
						var/mob/living/carbon/human/H = user
						if(H.dna)
							default = H.dna.unique_enzymes
					var/new_dna_hash = tgui_input_text(user, "What DNA hash would you like to be written on this card?", "Agent Card DNA Hash", default ? html_decode(default) : "", MAX_NAME_LEN, encode = FALSE)
					if(!isnull(new_dna_hash) && tgui_status(user, state) == STATUS_INTERACTIVE)
						src.dna_hash = sanitize(new_dna_hash)
						to_chat(user, SPAN_NOTICE("DNA hash changed to '[dna_hash]'."))
						return TRUE
				if("Fingerprint Hash")
					var/default = fingerprint_hash
					if(default == initial(fingerprint_hash) && ishuman(user))
						var/mob/living/carbon/human/H = user
						if(H.dna)
							default = md5(H.dna.uni_identity)
					var/new_fingerprint_hash = tgui_input_text(user, "What fingerprint hash would you like to be written on this card?", "Agent Card Fingerprint Hash", default ? html_decode(default) : "", MAX_NAME_LEN, encode = FALSE)
					if(!isnull(new_fingerprint_hash) && tgui_status(user, state) == STATUS_INTERACTIVE)
						src.fingerprint_hash = sanitize(new_fingerprint_hash)
						to_chat(user, SPAN_NOTICE("Fingerprint hash changed to '[fingerprint_hash]'."))
						return TRUE
				if("Name")
					var/new_name = tgui_input_text(user, "What name would you like to put on this card?", "Agent Card Name", registered_name ? html_decode(registered_name) : "", MAX_NAME_LEN, encode = FALSE)
					if(!isnull(new_name) && tgui_status(user, state) == STATUS_INTERACTIVE)
						src.registered_name = sanitizeName(new_name, allow_numbers = TRUE)
						to_chat(user, SPAN_NOTICE("Name changed to '[registered_name]'."))
						return TRUE
				if("Photo")
					set_id_photo(user)
					to_chat(user, SPAN_NOTICE("Photo changed."))
					return TRUE
				if("Sex")
					var/new_sex = tgui_input_text(user, "What sex would you like to put on this card?", "Agent Card Sex", sex ? html_decode(sex) : "", MAX_NAME_LEN, encode = FALSE)
					if(!isnull(new_sex) && tgui_status(user, state) == STATUS_INTERACTIVE)
						src.sex = sanitize(new_sex)
						to_chat(user, SPAN_NOTICE("Sex changed to '[sex]'."))
						return TRUE
				if("Factory Reset")
					if(tgui_alert(user, "This will factory reset the card, including access and owner. Continue?", "Factory Reset", list("No", "Yes")) == "Yes" && tgui_status(user, state) == STATUS_INTERACTIVE)
						age = initial(age)
						formal_name_prefix = initial(formal_name_prefix)
						formal_name_suffix = initial(formal_name_suffix)
						access = syndicate_access.Copy()
						assignment = initial(assignment)
						blood_type = initial(blood_type)
						dna_hash = initial(dna_hash)
						electronic_warfare = initial(electronic_warfare)
						fingerprint_hash = initial(fingerprint_hash)
						icon_state = initial(icon_state)
						color = initial(color)
						detail_color = initial(detail_color)
						extra_details = initial(extra_details)
						SetName(initial(name))
						registered_name = initial(registered_name)
						unset_registered_user()
						sex = initial(sex)
						military_branch = initial(military_branch)
						military_rank = initial(military_rank)
						to_chat(user, SPAN_NOTICE("All information has been deleted from \the [src]."))
						return TRUE
				if("Branch")
					if(!(GLOB.using_map.flags & MAP_HAS_BRANCH))
						return FALSE
					var/list/branches = GLOB.mil_branches.spawn_branches()
					var/new_branch = tgui_input_list(user, "What branch of service would you like to put on this card?", "Agent Card Branch", branches)
					if(!isnull(new_branch) && (new_branch in branches) && tgui_status(user, state) == STATUS_INTERACTIVE)
						src.military_branch = branches[new_branch]
						to_chat(user, SPAN_NOTICE("Branch changed to '[military_branch.name]'."))
						return TRUE
				if("Rank")
					if(!military_branch || !(GLOB.using_map.flags & MAP_HAS_RANK))
						return FALSE
					var/list/ranks = GLOB.mil_branches.spawn_ranks(military_branch.name)
					var/new_rank = tgui_input_list(user, "What rank would you like to put on this card?", "Agent Card Rank", ranks)
					if(!isnull(new_rank) && (new_rank in ranks) && tgui_status(user, state) == STATUS_INTERACTIVE)
						src.military_rank = ranks[new_rank]
						to_chat(user, SPAN_NOTICE("Rank changed to '[military_rank.name]'."))
						return TRUE
			return FALSE
// [/SIERRA-EDIT]

/obj/item/card/id/syndicate/proc/register_user(mob/user)
	if(!istype(user) || user == registered_user)
		return FALSE
	unset_registered_user()
	registered_user = user
	user.set_id_info(src)
	GLOB.destroyed_event.register(user, src, TYPE_PROC_REF(/obj/item/card/id/syndicate, unset_registered_user))
	return TRUE

/obj/item/card/id/syndicate/proc/unset_registered_user(mob/user)
	if(!registered_user || (user && user != registered_user))
		return
	GLOB.destroyed_event.unregister(registered_user, src)
	registered_user = null

/obj/item/card/id/syndicate/CanUseTopic(mob/user, datum/topic_state/state, href_list)
	if(!(href_list && href_list["look_at_id"]) && (user != registered_user))
		return STATUS_CLOSE
	return ..()

/obj/item/card/id/syndicate/Topic(href, href_list, datum/topic_state/state)
	if(..())
		return 1

	var/user = usr
	if(href_list["electronic_warfare"])
		electronic_warfare = text2num(href_list["electronic_warfare"])
		to_chat(user, SPAN_NOTICE("Electronic warfare [electronic_warfare ? "enabled" : "disabled"]."))
	else if(href_list["set"])
		switch(href_list["set"])
			if("Age")
				var/new_age = input(user,"What age would you like to put on this card?","Agent Card Age", age) as null|num
				if(!isnull(new_age) && CanUseTopic(user, state))
					if(new_age < 0)
						age = initial(age)
					else
						age = new_age
					to_chat(user, SPAN_NOTICE("Age has been set to '[age]'."))
					. = 1
			if("Prefix")
				var/new_prefix = sanitizeSafe(input(user,"What title prefix would you like to put on this card?","Agent Card Prefix", age) as text, MAX_NAME_LEN)
				if(!isnull(new_prefix) && CanUseTopic(user, state))
					formal_name_prefix = new_prefix
					to_chat(user, SPAN_NOTICE("Title prefix has been set to '[formal_name_prefix]'."))
					. = 1
			if("Suffix")
				var/new_suffix = sanitizeSafe(input(user,"What title suffix would you like to put on this card?","Agent Card Suffix", age) as text, MAX_NAME_LEN)
				if(!isnull(new_suffix) && CanUseTopic(user, state))
					formal_name_suffix = new_suffix
					to_chat(user, SPAN_NOTICE("Title suffix has been set to '[formal_name_suffix]'."))
					. = 1
			if("Appearance")
				var/datum/card_state/choice = input(user, "Select the appearance for this card.", "Agent Card Appearance") as null|anything in id_card_states()
				if(choice && CanUseTopic(user, state))
					src.icon_state = choice.icon_state
					src.item_state = choice.item_state
					src.color = choice.color
					src.detail_color = choice.detail_color
					src.extra_details = choice.extra_details
					update_icon()
					to_chat(usr, SPAN_NOTICE("Appearance changed to [choice]."))
					. = 1
			if("Assignment")
				var/new_job = sanitize(input(user,"What assignment would you like to put on this card?\nChanging assignment will not grant or remove any access levels.","Agent Card Assignment", assignment) as null|text)
				if(!isnull(new_job) && CanUseTopic(user, state))
					src.assignment = new_job
					to_chat(user, SPAN_NOTICE("Occupation changed to '[new_job]'."))
					. = 1
			if("Blood Type")
				var/default = blood_type
				if(default == initial(blood_type) && ishuman(user))
					var/mob/living/carbon/human/H = user
					if(H.dna)
						default = H.dna.b_type
				var/new_blood_type = sanitize(input(user,"What blood type would you like to be written on this card?","Agent Card Blood Type",default) as null|text)
				if(!isnull(new_blood_type) && CanUseTopic(user, state))
					src.blood_type = new_blood_type
					to_chat(user, SPAN_NOTICE("Blood type changed to '[new_blood_type]'."))
					. = 1
			if("DNA Hash")
				var/default = dna_hash
				if(default == initial(dna_hash) && ishuman(user))
					var/mob/living/carbon/human/H = user
					if(H.dna)
						default = H.dna.unique_enzymes
				var/new_dna_hash = sanitize(input(user,"What DNA hash would you like to be written on this card?","Agent Card DNA Hash",default) as null|text)
				if(!isnull(new_dna_hash) && CanUseTopic(user, state))
					src.dna_hash = new_dna_hash
					to_chat(user, SPAN_NOTICE("DNA hash changed to '[new_dna_hash]'."))
					. = 1
			if("Fingerprint Hash")
				var/default = fingerprint_hash
				if(default == initial(fingerprint_hash) && ishuman(user))
					var/mob/living/carbon/human/H = user
					if(H.dna)
						default = md5(H.dna.uni_identity)
				var/new_fingerprint_hash = sanitize(input(user,"What fingerprint hash would you like to be written on this card?","Agent Card Fingerprint Hash",default) as null|text)
				if(!isnull(new_fingerprint_hash) && CanUseTopic(user, state))
					src.fingerprint_hash = new_fingerprint_hash
					to_chat(user, SPAN_NOTICE("Fingerprint hash changed to '[new_fingerprint_hash]'."))
					. = 1
			if("Name")
				var/new_name = sanitizeName(input(user,"What name would you like to put on this card?","Agent Card Name", registered_name) as null|text, allow_numbers=TRUE)
				if(!isnull(new_name) && CanUseTopic(user, state))
					src.registered_name = new_name
					to_chat(user, SPAN_NOTICE("Name changed to '[new_name]'."))
					. = 1
			if("Photo")
				set_id_photo(user)
				to_chat(user, SPAN_NOTICE("Photo changed."))
				. = 1
			if("Sex")
				var/new_sex = sanitize(input(user,"What sex would you like to put on this card?","Agent Card Sex", sex) as null|text)
				if(!isnull(new_sex) && CanUseTopic(user, state))
					src.sex = new_sex
					to_chat(user, SPAN_NOTICE("Sex changed to '[new_sex]'."))
					. = 1
			if("Factory Reset")
				if(alert("This will factory reset the card, including access and owner. Continue?", "Factory Reset", "No", "Yes") == "Yes" && CanUseTopic(user, state))
					age = initial(age)
					formal_name_prefix = initial(formal_name_prefix)
					formal_name_suffix = initial(formal_name_suffix)
					access = syndicate_access.Copy()
					assignment = initial(assignment)
					blood_type = initial(blood_type)
					dna_hash = initial(dna_hash)
					electronic_warfare = initial(electronic_warfare)
					fingerprint_hash = initial(fingerprint_hash)
					icon_state = initial(icon_state)
					color = initial(color)
					detail_color = initial(detail_color)
					extra_details = initial(extra_details)
					SetName(initial(name))
					registered_name = initial(registered_name)
					unset_registered_user()
					sex = initial(sex)
					military_branch = initial(military_branch)
					military_rank = initial(military_rank)
					to_chat(user, SPAN_NOTICE("All information has been deleted from \the [src]."))
					. = 1
			if("Branch")
				var/new_branch = sanitize(input(user,"What branch of service would you like to put on this card?","Agent Card Branch") as null|anything in GLOB.mil_branches.spawn_branches())
				if(!isnull(new_branch) && CanUseTopic(user, state))
					src.military_branch =  GLOB.mil_branches.spawn_branches()[new_branch]
					to_chat(user, SPAN_NOTICE("Branch changed to '[military_branch.name]'."))
					. = 1
			if("Rank")
				var/new_rank = sanitize(input(user,"What rank would you like to put on this card?","Agent Card Rank") as null|anything in GLOB.mil_branches.spawn_ranks(military_branch.name))
				if(!isnull(new_rank) && CanUseTopic(user, state))
					src.military_rank = GLOB.mil_branches.spawn_ranks(military_branch.name)[new_rank]
					to_chat(user, SPAN_NOTICE("Rank changed to '[military_rank.name]'."))
					. = 1

	// Always update the UI, or buttons will spin indefinitely
// [SIERRA-EDIT] - Update TGUI instead of NanoUI
	SStgui.update_uis(src)
// [/SIERRA-EDIT]

var/global/list/id_card_states
/proc/id_card_states()
	RETURN_TYPE(/list)
	if(!id_card_states)
		id_card_states = list()
		for(var/path in typesof(/obj/item/card/id))
			var/obj/item/card/id/ID = path
			var/datum/card_state/CS = new()
			CS.icon_state = initial(ID.icon_state)
			CS.item_state = initial(ID.item_state)
			CS.color = initial(ID.color)
			CS.detail_color = initial(ID.detail_color)
			CS.extra_details = initial(ID.extra_details)
			CS.name = initial(ID.name)
			if (initial(ID.job_access_type))
				var/datum/job/J = initial(ID.job_access_type)
				CS.name += " ([initial(J.title)]) "
			CS.name += " - [initial(ID.icon_state)]"
			var/color_pair = ""
			if(CS.color)
				color_pair += CS.color
			if(CS.detail_color)
				color_pair += "/[CS.detail_color]"
			if(color_pair)
				CS.name += " - [color_pair]"
			id_card_states += CS
		id_card_states = dd_sortedObjectList(id_card_states)

	return id_card_states

/datum/card_state
	var/name
	var/icon_state
	var/item_state
	var/color
	var/detail_color
	var/details
	var/extra_details

/datum/card_state/dd_SortValue()
	return name
