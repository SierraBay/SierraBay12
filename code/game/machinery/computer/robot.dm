/obj/machinery/computer/robotics
	name = "robotics control console"
	desc = "Used to remotely lockdown or monitor linked synthetics."
	icon = 'icons/obj/machines/computer.dmi'
	icon_keyboard = "mining_key"
	icon_screen = "robot"
	light_color = "#a97faa"
	req_access = list(access_robotics)
	machine_name = "robotics control console"
	machine_desc = "A control console that maintains a radio link with ship synthetics. Allows remote monitoring of them, as well as locking down their movement systems."

/obj/machinery/computer/robotics/interface_interact(mob/user)
	ui_interact(user)
	return TRUE

/obj/machinery/computer/robotics/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	if(!allowed(user))
		to_chat(user, SPAN_WARNING("Access Denied"))
		return
	tgui_interact(user)

/obj/machinery/computer/robotics/CanUseTopic(user)
	if(!allowed(user))
		to_chat(user, SPAN_WARNING("Access Denied"))
		return STATUS_CLOSE
	return ..()

/obj/machinery/computer/robotics/OnTopic(mob/user, href_list)
	// Locks or unlocks the cyborg
	if (href_list["lockdown"])
		var/mob/living/silicon/robot/target = get_cyborg_by_name(href_list["lockdown"])
		if(!target || !istype(target))
			return TOPIC_HANDLED

		if(isAI(user) && (target.connected_ai != user))
			to_chat(user, SPAN_WARNING("Access Denied. This robot is not linked to you."))
			return TOPIC_HANDLED

		if(isrobot(user))
			to_chat(user, SPAN_WARNING("Access Denied."))
			return TOPIC_HANDLED

		var/choice = input("Really [target.lockcharge ? "unlock" : "lockdown"] [target.name] ?") in list ("Yes", "No")
		if(choice != "Yes")
			return TOPIC_HANDLED

		if(!target || !istype(target))
			return TOPIC_HANDLED

		if(target.SetLockdown(!target.lockcharge))
			log_and_message_admins("[target.lockcharge ? "locked down" : "released"] [target.name]!")
			if(target.lockcharge)
				to_chat(target, SPAN_DANGER("You have been locked down!"))
			else
				to_chat(target, SPAN_NOTICE("Your lockdown has been lifted!"))
		else
			to_chat(user, SPAN_WARNING("ERROR: Lockdown attempt failed."))
		. = TOPIC_REFRESH

	// Remotely hacks the cyborg. Only antag AIs can do this and only to linked cyborgs.
	else if (href_list["hack"])
		var/mob/living/silicon/robot/target = get_cyborg_by_name(href_list["hack"])
		if(!target || !istype(target))
			return TOPIC_HANDLED

		// Antag AI checks
		if(!istype(user, /mob/living/silicon/ai) || !(user.mind.special_role && user.mind.original == user))
			to_chat(user, SPAN_WARNING("Access Denied"))
			return TOPIC_HANDLED

		if(target.emagged)
			to_chat(user, "Robot is already hacked.")
			return TOPIC_HANDLED

		var/choice = input("Really hack [target.name]? This cannot be undone.") in list("Yes", "No")
		if(choice != "Yes")
			return TOPIC_HANDLED

		if(!target || !istype(target))
			return TOPIC_HANDLED

		log_and_message_admins("emagged [target.name] using robotic console!")
		target.emagged = TRUE
		to_chat(target, SPAN_NOTICE("Failsafe protocols overriden. New tools available."))
		. = TOPIC_REFRESH

	else if (href_list["message"])
		var/mob/living/silicon/robot/target = get_cyborg_by_name(href_list["message"])
		if(!target || !istype(target))
			return

		var/message = sanitize(input("Enter message to transmit to the synthetic.") as null|text)
		if(!message || !istype(target))
			return

		log_and_message_admins("sent message '[message]' to [target.name] using robotics control console!")
		to_chat(target, SPAN_NOTICE("New remote message received using R-SSH protocol:"))
		to_chat(target, message)
		. = TOPIC_REFRESH

// Proc: get_cyborgs()
// Parameters: 1 (operator - mob which is operating the console.)
// Description: Returns NanoUI-friendly list of accessible cyborgs.
/obj/machinery/computer/robotics/proc/get_cyborgs(mob/operator)
	var/list/robots = list()

	for(var/mob/living/silicon/robot/R in GLOB.silicon_mobs)
		// Ignore drones
		if(isdrone(R))
			continue
		// Ignore antagonistic cyborgs
		if(R.scrambledcodes)
			continue

		var/list/robot = list()
		robot["name"] = R.name
		var/turf/T = get_turf(R)
		var/area/A = get_area(T)

		if(istype(T) && istype(A) && (T.z in GLOB.using_map.contact_levels))
			robot["location"] = "[A.name] ([T.x], [T.y])"
		else
			robot["location"] = "Unknown"

		if(R.stat)
			robot["status"] = "Not Responding"
		else if (R.lockcharge)
			robot["status"] = "Lockdown"
		else
			robot["status"] = "Operational"

		if(R.cell)
			robot["cell"] = 1
			robot["cell_capacity"] = R.cell.maxcharge
			robot["cell_current"] = R.cell.charge
			robot["cell_percentage"] = round(R.cell.percent())
		else
			robot["cell"] = 0

		robot["module"] = R.module ? R.module.name : "None"
		robot["master_ai"] = R.connected_ai ? R.connected_ai.name : "None"
		robot["hackable"] = 0
		// Antag AIs know whether linked cyborgs are hacked or not.
		if(operator && istype(operator, /mob/living/silicon/ai) && (R.connected_ai == operator) && (operator.mind.special_role && operator.mind.original == operator))
			robot["hacked"] = R.emagged ? 1 : 0
			robot["hackable"] = R.emagged? 0 : 1
		robots.Add(list(robot))
	return robots

// Proc: get_cyborg_by_name()
// Parameters: 1 (name - Cyborg we are trying to find)
// Description: Helper proc for finding cyborg by name
/obj/machinery/computer/robotics/proc/get_cyborg_by_name(name)
	if (!name)
		return
	for(var/mob/living/silicon/robot/R in GLOB.silicon_mobs)
		if(R.name == name)
			return R

/obj/machinery/computer/robotics/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/computer/robotics/tgui_status(mob/user, datum/tgui_state/state)
	if(!allowed(user))
		return STATUS_CLOSE
	return ..()

/obj/machinery/computer/robotics/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "RobotControl", "Robotics Control Console")
		ui.open()

/obj/machinery/computer/robotics/proc/tgui_is_antag_ai(mob/user)
	return isAI(user) && user.mind?.special_role && user.mind.original == user

/obj/machinery/computer/robotics/proc/tgui_find_cyborg(raw_ref)
	if(!istext(raw_ref) || !length(raw_ref))
		return null
	var/mob/living/silicon/robot/target = locate(raw_ref)
	if(!istype(target) || QDELETED(target) || !(target in GLOB.silicon_mobs))
		return null
	if(isdrone(target) || target.scrambledcodes)
		return null
	return target

/obj/machinery/computer/robotics/proc/tgui_serialize_cyborg(mob/living/silicon/robot/R, mob/user)
	var/turf/T = get_turf(R)
	var/area/A = get_area(T)
	var/location = (istype(T) && istype(A) && (T.z in GLOB.using_map.contact_levels)) ? "[strip_improper(A.name)] ([T.x], [T.y])" : "Unknown"
	var/status = R.stat ? "Not Responding" : (R.lockcharge ? "Lockdown" : "Operational")
	var/is_antag_ai = tgui_is_antag_ai(user) && (R.connected_ai == user)
	return list(
		"ref" = "\ref[R]",
		"name" = strip_improper(R.name),
		"location" = location,
		"status" = status,
		"locked_down" = !!R.lockcharge,
		"responding" = !R.stat,
		"cell" = !!R.cell,
		"cell_capacity" = R.cell ? R.cell.maxcharge : 0,
		"cell_current" = R.cell ? round(R.cell.charge) : 0,
		"cell_percentage" = R.cell ? clamp(round(R.cell.percent()), 0, 100) : 0,
		"module" = R.module ? strip_improper(R.module.name) : "None",
		"master_ai" = R.connected_ai ? strip_improper(R.connected_ai.name) : "None",
		"can_lockdown" = !isrobot(user) && (!isAI(user) || R.connected_ai == user),
		"hackable" = is_antag_ai && !R.emagged,
		"hacked" = is_antag_ai && !!R.emagged,
	)

/obj/machinery/computer/robotics/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/robots = list()
	for(var/mob/living/silicon/robot/R as anything in GLOB.silicon_mobs)
		if(!istype(R) || QDELETED(R) || isdrone(R) || R.scrambledcodes)
			continue
		robots += list(tgui_serialize_cyborg(R, user))
	return list(
		"robots" = robots,
		"is_ai" = !!isAI(user),
		"is_robot" = !!isrobot(user),
	)

/obj/machinery/computer/robotics/proc/tgui_toggle_lockdown(mob/user, mob/living/silicon/robot/target)
	if(isrobot(user))
		to_chat(user, SPAN_WARNING("Access Denied."))
		return FALSE
	if(isAI(user) && target.connected_ai != user)
		to_chat(user, SPAN_WARNING("Access Denied. This robot is not linked to you."))
		return FALSE
	if(target.SetLockdown(!target.lockcharge))
		log_and_message_admins("[target.lockcharge ? "locked down" : "released"] [target.name]!", user, src)
		to_chat(target, target.lockcharge ? SPAN_DANGER("You have been locked down!") : SPAN_NOTICE("Your lockdown has been lifted!"))
		return TRUE
	to_chat(user, SPAN_WARNING("ERROR: Lockdown attempt failed."))
	return FALSE

/obj/machinery/computer/robotics/proc/tgui_hack_cyborg(mob/user, mob/living/silicon/robot/target)
	if(!tgui_is_antag_ai(user) || target.connected_ai != user)
		to_chat(user, SPAN_WARNING("Access Denied"))
		return FALSE
	if(target.emagged)
		to_chat(user, SPAN_WARNING("Robot is already hacked."))
		return FALSE
	log_and_message_admins("emagged [target.name] using robotics control console!", user, src)
	target.emagged = TRUE
	to_chat(target, SPAN_NOTICE("Failsafe protocols overriden. New tools available."))
	return TRUE

/obj/machinery/computer/robotics/proc/tgui_message_cyborg(mob/user, mob/living/silicon/robot/target, datum/tgui_state/state)
	var/message = tgui_input_text(user, "Enter message to transmit to [target.name].", "R-SSH Message", max_length = MAX_MESSAGE_LEN, encode = TRUE)
	if(!message || QDELETED(target) || tgui_status(user, state) != STATUS_INTERACTIVE)
		return FALSE
	log_and_message_admins("sent message '[message]' to [target.name] using robotics control console!", user, src)
	to_chat(target, SPAN_NOTICE("New remote message received using R-SSH protocol:"))
	to_chat(target, message)
	return TRUE

/obj/machinery/computer/robotics/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/mob/user = ui.user
	if(!allowed(user))
		return FALSE
	var/mob/living/silicon/robot/target = tgui_find_cyborg(params["ref"])
	if(!target)
		return FALSE
	switch(action)
		if("lockdown")
			return tgui_toggle_lockdown(user, target)
		if("hack")
			return tgui_hack_cyborg(user, target)
		if("message")
			return tgui_message_cyborg(user, target, state)
	return FALSE
