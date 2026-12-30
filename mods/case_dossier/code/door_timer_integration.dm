/obj/machinery/door_timer/var/datum/computer_file/data/punishment/linked_punishment
/obj/machinery/door_timer/var/sentence_active = FALSE


/obj/machinery/door_timer/proc/load_from_punishment_log(mob/user)
	var/list/options = list()
	var/list/lookup = list()
	for(var/datum/computer_file/data/punishment/P as anything in GLOB.all_punishments)
		if(QDELETED(P) || !P.is_active_brig_sentence())
			continue
		var/label = "[P.fields["offender_name"]] - [P.fields["brig_minutes"]] min ([P.fields["authorized_by"]])"
		options += label
		lookup[label] = P

	if(!LAZYLEN(options))
		to_chat(user, SPAN_WARNING("No active brig sentences found in SecMate."))
		return

	var/choice = input(user, "Select a sentence to load into [id].", "SecMate") as null|anything in options
	if(!choice || timing)
		return

	var/datum/computer_file/data/punishment/P = lookup[choice]
	if(!istype(P) || QDELETED(P))
		return
	linked_punishment = P
	timeset(text2num(P.fields["brig_minutes"]) * 60)
	to_chat(user, SPAN_NOTICE("Loaded [P.fields["brig_minutes"]] minute sentence for [P.fields["offender_name"]]."))

/obj/machinery/door_timer/timer_start()
	. = ..()
	if(. && linked_punishment && !QDELETED(linked_punishment))
		sentence_active = TRUE

/obj/machinery/door_timer/timer_end(broadcast_to_huds = 0)
	var/was_sentence_active = sentence_active
	. = ..()
	if(. && was_sentence_active)
		sentence_active = FALSE
		if(broadcast_to_huds && linked_punishment && !QDELETED(linked_punishment))
			linked_punishment.mark_served()
			broadcast_security_hud_message("Brig sentence for <b>[secmate_escape_html(linked_punishment.fields["offender_name"])]</b> completed on [id].", src)
			secmate_record_activity(null, "Sentence Served", "Punishment #[linked_punishment.uid] ([linked_punishment.fields["offender_name"]]) served on [id]", secmate_find_case_by_uid(linked_punishment.linked_case_uid))
			linked_punishment = null

/obj/machinery/door_timer/OnTopic(mob/user, list/href_list, state)
	. = ..()
	if (href_list["load_punishment"])
		if(!timing)
			load_from_punishment_log(user)
		. = TOPIC_REFRESH
		update_icon()
