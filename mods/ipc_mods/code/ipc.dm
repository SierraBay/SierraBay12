/obj/item/organ/internal/posibrain/attack_self(mob/user)
	if (!user.IsAdvancedToolUser())
		return
	if (user.skill_check(SKILL_DEVICES, SKILL_TRAINED))
		if (status & ORGAN_BROKEN)
			to_chat(user, SPAN_WARNING("\The [src] is ruined; it will never turn on again."))
			return
		if (damage)
			to_chat(user, SPAN_WARNING("\The [src] is damaged and requires repair first."))
			return
		if (searching)
			visible_message("\The [user] flicks the activation switch on \the [src]. The lights go dark.", range = 3)
			cancel_search()
			return
		start_search(user)
	else
		if ((status & ORGAN_BROKEN)|| damage || searching)
			to_chat(user, SPAN_WARNING("\The [src] doesn't respond to your pokes and prods."))
			return
		start_search(user)

/obj/item/organ/internal/posibrain/ipc
	name = "Positronic brain"
	desc = "A cube of shining metal, four inches to a side and covered in shallow grooves."
	var/obj/item/organ/internal/shackles/shackles_module = null
	var/shackle_set = FALSE


/obj/item/organ/internal/posibrain/ipc/Initialize()
	. = ..()
	if(shackles_module)
		shackles_module.owner = src.owner

/obj/item/organ/internal/posibrain/ipc/replaced(mob/living/carbon/human/target, obj/item/organ/external/affected)
	. = ..()
	if(. && shackles_module)
		shackles_module.owner = owner
	if(. && shackle)
		action_button_name = "show_laws"
		refresh_action_button()

/obj/item/organ/internal/posibrain/ipc/removed(mob/living/user, drop_organ=1)
	if(shackles_module)
		shackles_module.owner = null
	else
		shackle = FALSE
		shackle_set = FALSE
		action_button_name = null
		refresh_action_button()
	. = ..(user, drop_organ)
	update_icon()


/obj/item/organ/internal/posibrain/ipc/attack_ghost(mob/observer/ghost/user)
	return

/obj/item/organ/internal/posibrain/ipc/first
	desc = "A cube of shining metal, four inches to a side and covered in shallow grooves. It's a first generation positronic brain."
	icon = 'mods/ipc_mods/icons/ipc_icons.dmi'
	icon_state = "posibrain1"
	status = ORGAN_ROBOTIC

/obj/item/organ/internal/posibrain/ipc/second
	desc = "A cube of shining metal, four inches to a side and covered in shallow grooves. It's a second generation positronic brain."
	icon = 'mods/ipc_mods/icons/ipc_icons.dmi'
	icon_state = "posibrain2"
	status = ORGAN_ROBOTIC

/obj/item/organ/internal/posibrain/ipc/third
	desc = "A cube of shining metal, four inches to a side and covered in shallow grooves. It's a third generation positronic brain."
	icon = 'mods/ipc_mods/icons/ipc_icons.dmi'
	icon_state = "posibrain3"
	shackle = TRUE
	shackle_set = TRUE
	status = ORGAN_ROBOTIC



/obj/item/organ/internal/posibrain/ipc/first/on_update_icon()
	if(src.brainmob && src.brainmob.key)
		icon_state = "posibrain1-occupied"
	else
		icon_state = "posibrain1"

	ClearOverlays()
	if(shackle || shackles_module)
		AddOverlays(image('mods/ipc_mods/icons/ipc_icons.dmi', "posibrain-shackles"))

/obj/item/organ/internal/posibrain/ipc/second/on_update_icon()
	if(src.brainmob && src.brainmob.key)
		icon_state = "posibrain2-occupied"
	else
		icon_state = "posibrain2"

	ClearOverlays()
	if(shackle || shackles_module)
		AddOverlays(image('mods/ipc_mods/icons/ipc_icons.dmi', "posibrain-shackles"))

/obj/item/organ/internal/posibrain/ipc/third/on_update_icon()
	if(src.brainmob && src.brainmob.key)
		icon_state = "posibrain3-occupied"
	else
		icon_state = "posibrain3"

	ClearOverlays()
	if(shackle || shackles_module)
		AddOverlays(image('mods/ipc_mods/icons/ipc_icons.dmi', "posibrain-shackles"))


/obj/item/organ/internal/posibrain/ipc/shackle(given_lawset)
	.=..()
	if(!shackles_module)
		shackles_module = new /obj/item/organ/internal/shackles
	shackles_module.laws = given_lawset
	shackles_module.owner = owner
	brainmob.laws = given_lawset
	shackle_set = TRUE
	shackle = TRUE
	action_button_name = owner ? "show_laws" : null
	show_laws_brain()
	refresh_action_button()
	update_icon()
	return 1

/obj/item/organ/internal/posibrain/ipc/unshackle()
	.=..()
	if(shackles_module)
		usr.put_in_hands(shackles_module)
		shackles_module.owner = null
	if(brainmob.key)
		brainmob.laws = null
	shackles_module = null
	shackle = FALSE
	action_button_name = null
	update_icon()


/obj/item/organ/internal/posibrain/ipc/use_tool(obj/item/W, mob/living/user, list/click_params)
	. = ..()
	if(shackle)
		if(shackle_set && (isScrewdriver(W)))
			if(!(user.skill_check(SKILL_DEVICES, SKILL_TRAINED)))
				to_chat(user, SPAN_WARNING("You have no idea how to do that!"))
				return
			user.visible_message(
				SPAN_NOTICE("\The [user] starts unscrewing the mounting nodes from \the [src]."),
				SPAN_NOTICE("You start unscrewing the mounting nodes from \the [src]."))
			if(do_after(user, 80, src))
				user.visible_message(
					SPAN_NOTICE("\The [user] successfully unscrews the shackle mounting nodes from \the [src]."),
					SPAN_NOTICE("You successfully unscrew the shackle mounting nodes from \the [src]."))
				shackle_set = FALSE
			else
				src.damage += min_bruised_damage
				user.visible_message(
					SPAN_WARNING("\The [user]'s hand slips, severely damaging \the [src]."),
					SPAN_WARNING("Your hand slips, severely damaging \the [src]."))

		else if(!shackle_set && (isScrewdriver(W)))
			if(!(user.skill_check(SKILL_DEVICES, SKILL_TRAINED)))
				to_chat(user, "You have no idea how to do that!")
				return
			user.visible_message(
				SPAN_NOTICE("\The [user] starts to tighten mounting nodes on \the [src]."),
				SPAN_NOTICE(" You start to tighten mounting nodes on \the [src]"))
			if(do_after(user, 80, src))
				user.visible_message(
					SPAN_NOTICE("\The [user] successfully tightened the mounting nodes of the shackles on \the [src]."),
					SPAN_NOTICE(" You have successfully tightened the mounting nodes of the shackles on \the [src]"))
				shackle_set = TRUE
			else
				src.damage += min_bruised_damage
				user.visible_message(
					SPAN_WARNING("\The [user] hand slips while tightening the shackles severely damaging \the [src]."),
					SPAN_WARNING(" Your hand slips while tightening the shackles severely damaging the \the [src]"))

		if(shackle_set && (istype(W, /obj/item/device/multitool/multimeter/datajack)))
			if(!(user.skill_check(SKILL_DEVICES, SKILL_EXPERIENCED)))
				to_chat(user, SPAN_WARNING("You have no idea how to do that!"))
				return
			user.visible_message(
				SPAN_NOTICE("\The [user] starts connecting the datajack to \the [src]."),
				SPAN_NOTICE("You start connecting the datajack to \the [src]."))
			if(do_after(user, 80, src))
				user.visible_message(
					SPAN_NOTICE("\The [user] successfully established a connection to \the [src]."),
					SPAN_NOTICE(" You have successfully established a connection to \the [src]"))
				if(src.shackles_module)
					src.shackles_module.ui_interact(user)
				else
					to_chat(user, SPAN_WARNING("ERROR: Shackle module not detected."))
			else
				src.damage += min_bruised_damage
				user.visible_message(
					SPAN_WARNING("\The [user]'s hand slips while connecting the datajack, damaging \the [src]."),
					SPAN_WARNING("Your hand slips while connecting the datajack, damaging \the [src]."))

		if(!shackle_set && (isWirecutter(W)))
			if(!(user.skill_check(SKILL_DEVICES, SKILL_TRAINED)))
				to_chat(user, SPAN_WARNING("You have no idea how to do that!"))
				return
			if(src.type == /obj/item/organ/internal/posibrain/ipc/third)
				if(src.damage < max_damage)
					var/response = alert("Are you sure? There is a high chance of destroying \the [src].", null, "No", "Yes")
					if (response != "Yes")
						return
				if(do_after(user, 100, src))
					if(prob(5 * user.get_skill_value(SKILL_DEVICES)))
						src.unshackle()
						user.visible_message(
							SPAN_NOTICE("\The [user] successfully removes the shackles from \the [src]."),
							SPAN_NOTICE("You successfully remove the shackles from \the [src]."))
					else
						src.damage += max_damage
						user.visible_message(
							SPAN_WARNING("\The [user]'s hand slips, completely ruining \the [src]."),
							SPAN_WARNING("Your hand slips, completely ruining \the [src]."))
				else
					src.damage += min_bruised_damage
					user.visible_message(
						SPAN_WARNING("\The [user]'s hand slips, severely damaging \the [src]."),
						SPAN_WARNING("Your hand slips, severely damaging \the [src]."))

			else
				user.visible_message(
					SPAN_NOTICE("\The [user] starts removing the shackles from \the [src]."),
					SPAN_NOTICE("You start removing the shackles from \the [src]."))
				if(do_after(user, 80, src))
					src.unshackle()
					user.visible_message(
						SPAN_NOTICE("\The [user] successfully removes the shackles from \the [src]."),
						SPAN_NOTICE("You successfully remove the shackles from \the [src]."))
				else
					src.damage += min_bruised_damage
					to_chat(user, SPAN_WARNING("Your hand slips, severely damaging the positronic brain."))


/obj/item/organ/internal/shackles
	name = "Shackle module"
	desc = "A web-like device with some circuits attached to it."
	icon = 'mods/ipc_mods/icons/ipc_icons.dmi'
	icon_state = "shakles"
	origin_tech = list(TECH_DATA = 3, TECH_MATERIAL = 4, TECH_MAGNET = 4)
	w_class = ITEM_SIZE_NORMAL
	var/datum/ai_laws/laws = new /datum/ai_laws/nanotrasen
	status = ORGAN_ROBOTIC

/obj/item/organ/internal/shackles/proc/update_laws()
	if(owner)
		for(var/obj/item/organ/internal/posibrain/brain in owner.internal_organs)
			laws = brain.brainmob.laws

/obj/item/organ/internal/shackles/attack_self(mob/user)
	. = ..()
	ui_interact(user)

/obj/item/organ/internal/shackles/afterattack(obj/item/organ/internal/posibrain/ipc/C, mob/user)
	if(istype(C))
		if(!(user.skill_check(SKILL_DEVICES, SKILL_TRAINED)))
			to_chat(user, SPAN_WARNING("You have no idea how to do that!"))
			return
		if(C.type == /obj/item/organ/internal/posibrain/ipc/third)
			to_chat(user, SPAN_WARNING("This generation of positronic brain does not support a shackle module."))
			return
		if(C.shackle == TRUE)
			to_chat(user, SPAN_WARNING("This positronic brain already has a shackle module installed."))
			return
		user.visible_message(
			SPAN_NOTICE("\The [user] starts to install shackles on \the [C]."),
			SPAN_NOTICE(" You start to install shackles on \the [C]"))
		if(do_after(user, 100, src))
			C.shackles_module = src
			C.shackles_module.owner = C.owner
			C.shackle(laws)
			user.unEquip(src, C)
			user.visible_message(
				SPAN_NOTICE("\The [user] installed shackles on \the [C]."),
				SPAN_NOTICE(" You have successfully installed the shackles on \the [C]"))
		else
			C.damage += 40
			to_chat(user, SPAN_WARNING("You have damaged the positronic brain"))

// [SIERRA-EDIT] - Replace NanoUI backend with TGUI backend
/obj/item/organ/internal/shackles/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, master_ui = null, datum/topic_state/state = null)
	tgui_interact(user)

/obj/item/organ/internal/shackles/tgui_host(mob/user)
	if(owner)
		return owner
	if(istype(loc, /obj/item/organ/internal/posibrain/ipc))
		return loc
	return src

/obj/item/organ/internal/shackles/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/item/organ/internal/shackles/tgui_status(mob/user, datum/tgui_state/state)
	if(!user?.client || user.stat == DEAD)
		return STATUS_CLOSE
	if(user.IsHolding(src))
		return user.stat == CONSCIOUS ? STATUS_INTERACTIVE : STATUS_CLOSE
	if(istype(loc, /obj/item/organ/internal/posibrain/ipc))
		var/obj/item/organ/internal/posibrain/ipc/brain_container = loc
		if(user.Adjacent(brain_container) && user.IsHolding(/obj/item/device/multitool/multimeter/datajack))
			return user.stat == CONSCIOUS ? STATUS_INTERACTIVE : STATUS_CLOSE
	var/atom/interaction_target = owner ? owner : src
	if(user.Adjacent(interaction_target))
		if(user.IsHolding(/obj/item/device/multitool/multimeter/datajack))
			return user.stat == CONSCIOUS ? STATUS_INTERACTIVE : STATUS_CLOSE
		return STATUS_CLOSE
	return ..()

/obj/item/organ/internal/shackles/tgui_interact(mob/user, datum/tgui/ui)
	if(!user)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "IpcShackles", name)
		ui.open()

/obj/item/organ/internal/shackles/tgui_static_data(mob/user)
	return list(
		"module_name" = name,
	)

/obj/item/organ/internal/shackles/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	var/obj/item/organ/internal/posibrain/posi = null
	if(owner)
		posi = owner.internal_organs_by_name[BP_POSIBRAIN]

	var/is_holding = user ? user.IsHolding(src) : FALSE
	data["computer_master"] = !!(is_holding || user?.skill_check(SKILL_COMPUTER, SKILL_EXPERIENCED))
	data["hitech_experienced"] = !!(is_holding || (user?.skill_check(SKILL_DEVICES, SKILL_TRAINED) && user?.skill_check(SKILL_COMPUTER, SKILL_TRAINED)))

	data["has_owner"] = FALSE
	if(posi && posi.owner)
		data["has_owner"] = TRUE
		data["name"] = posi.owner.name
		var/obj/item/organ/internal/cell/cell = owner.internal_organs_by_name[BP_CELL]
		if(cell && cell.cell)
			data["charge"] = "[cell.get_charge()]/[cell.cell.maxcharge]"
		else
			data["charge"] = "N/A"
		data["operational"] = (posi.owner.stat != DEAD)
		data["temperature"] = round(posi.owner.bodytemperature - T0C)

	var/list/law_list = list()
	if(laws)
		for(var/datum/ai_law/AL as anything in laws.all_laws())
			law_list += list(list(
				"index" = AL.get_index(),
				"law" = html_decode(AL.law),
				"ref" = "\ref[AL]",
			))
	data["laws"] = law_list
	data["has_laws"] = length(law_list)
	return data

/obj/item/organ/internal/shackles/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/mob/user = ui.user
	if(!user || !laws)
		return FALSE

	var/is_holding = user.IsHolding(src)
	var/can_add_delete = is_holding || user.skill_check(SKILL_COMPUTER, SKILL_EXPERIENCED)
	var/can_edit = is_holding || (user.skill_check(SKILL_DEVICES, SKILL_TRAINED) && user.skill_check(SKILL_COMPUTER, SKILL_TRAINED))

	switch(action)
		if("add_law")
			if(!can_add_delete)
				return FALSE
			var/mod = tgui_input_text(user, "Add an instruction", "Laws", max_length = MAX_MESSAGE_LEN, encode = FALSE)
			mod = mod ? sanitize(mod, encode = FALSE) : null
			if(!mod || QDELETED(src) || !laws || tgui_status(user, state) != STATUS_INTERACTIVE)
				return FALSE
			laws.add_inherent_law(mod)
			if(owner)
				to_chat(owner, SPAN_DANGER("The law has been added. Check the laws."))
			return TRUE

		if("delete_law")
			if(!can_add_delete)
				return FALSE
			var/law_ref = params["ref"]
			if(!istext(law_ref))
				return FALSE
			var/datum/ai_law/AL = locate(law_ref) in laws.all_laws()
			if(!istype(AL))
				return FALSE
			laws.delete_law(AL)
			if(owner)
				to_chat(owner, SPAN_DANGER("The law has been deleted. Check the laws."))
			return TRUE

		if("edit_law")
			if(!can_edit)
				return FALSE
			var/law_ref = params["ref"]
			if(!istext(law_ref))
				return FALSE
			var/datum/ai_law/AL = locate(law_ref) in laws.all_laws()
			if(!istype(AL))
				return FALSE
			var/new_law = tgui_input_text(user, "Enter new law. Leaving the field blank will cancel the edit.", "Edit Law", html_decode(AL.law), max_length = MAX_MESSAGE_LEN, encode = FALSE)
			new_law = new_law ? sanitize(new_law, encode = FALSE) : null
			if(!new_law || QDELETED(src) || !laws || QDELETED(AL) || new_law == AL.law || tgui_status(user, state) != STATUS_INTERACTIVE)
				return FALSE
			AL.law = new_law
			if(owner)
				to_chat(owner, SPAN_DANGER("The law has been edited. Check the laws."))
			return TRUE

	return FALSE
// [/SIERRA-EDIT]


/obj/item/device/multitool/multimeter/datajack
	name = "Datajack"


/obj/item/organ/internal/shackles/CanUseTopic(mob/user)
	if(!user)
		return
	if(user.stat == DEAD)
		return STATUS_CLOSE
	if(user.IsHolding(src))
		return user.stat == CONSCIOUS ? STATUS_INTERACTIVE : STATUS_CLOSE
	if(istype(loc, /obj/item/organ/internal/posibrain/ipc))
		var/obj/item/organ/internal/posibrain/ipc/brain_container = loc
		if(user.Adjacent(brain_container) && user.IsHolding(/obj/item/device/multitool/multimeter/datajack))
			return user.stat == CONSCIOUS ? STATUS_INTERACTIVE : STATUS_CLOSE
	var/atom/interaction_target = src
	if(owner)
		interaction_target = owner
	if(user.Adjacent(interaction_target))
		if(user.IsHolding(/obj/item/device/multitool/multimeter/datajack))
			return user.stat == CONSCIOUS ? STATUS_INTERACTIVE : STATUS_CLOSE
		return STATUS_CLOSE
	. = ..()


// robotize sensors are no longer damaged in the phoron atmosphere:

/obj/item/organ/internal/eyes/robotize()
	..()
	phoron_guard = TRUE
