
/mob/var/tmp/list/_examine_chat_buffer

/proc/examinate(mob/user, atom/A)
	if ((is_blind(user) || user.stat) && !isobserver(user))
		// [SIERRA-EDIT] - TGChat
		to_chat(user, "<div class='examine-card examine-atom'><div class='examine-line'>Something is there but you can't see it.</div></div>")
		// [/SIERRA-EDIT]
		return
	user.face_atom(A)
	if (user.simulated)
		if (A.loc != user || user.IsHolding(A))
			for (var/mob/M in viewers(4, user))
				if (M == user)
					continue
				if (M.client && M.client.get_preference_value(/datum/client_preference/examine_messages) == GLOB.PREF_SHOW)
					if (M.is_blind() || user.is_invisible_to(M))
						continue
					to_chat(M, SPAN_SUBTLE("<b>\The [user]</b> looks at \the [A]."))
	var/distance = INFINITY
	var/is_adjacent = FALSE
	if (isghost(user) || user.is_real_dead())
		distance = 0
		is_adjacent = TRUE
	else
		var/turf/source_turf = get_turf(user)
		var/turf/target_turf = get_turf(A)
		if (source_turf && source_turf.z == target_turf?.z)
			distance = get_dist(source_turf, target_turf)
		is_adjacent = user.Adjacent(A)
	var/list/prev_buffer = user._examine_chat_buffer
	user._examine_chat_buffer = list()
	if (!A.examine(user, distance, is_adjacent))
		crash_with("Improper /examine() override: [log_info_line(A)]")
	if (!A.LateExamine(user, distance, is_adjacent))
		crash_with("Improper /LateExamine() override: [log_info_line(A)]")
	var/list/captured = user._examine_chat_buffer
	user._examine_chat_buffer = prev_buffer
	_flush_examine_card(user, captured)
//[SIERRA-ADD]
	if(user.is_species(SPECIES_IPC))
		ecscamera(user, A)


/proc/_flush_examine_card(mob/user, list/captured)
	if(!length(captured))
		return

	if(findtext(captured[1], "class='examine-card'"))
		to_chat(user, captured[1], handle_whitespace = FALSE)
		if(length(captured) > 1)
			var/list/extra = list("<div class='examine-card examine-atom'>")
			for(var/i in 2 to length(captured))
				var/line = captured[i]
				if(length(line))
					extra += "<div class='examine-line'>[line]</div>"
			extra += "</div>"
			if(length(extra) > 2)
				to_chat(user, jointext(extra, null), handle_whitespace = FALSE)
		return

	var/list/body_lines = list()
	var/list/codex_lines = list()
	var/header_html = captured[1]

	for(var/i in 2 to length(captured))
		var/entry = captured[i]
		if(!length(entry))
			continue
		if(findtext(entry, "class='examine-codex'"))
			codex_lines += entry
		else
			body_lines += "<div class='examine-line'>[entry]</div>"

	var/list/card = list("<div class='examine-card examine-atom'>", header_html)
	if(length(body_lines))
		card += "<hr class='examine-divider'>"
		card += body_lines
	if(length(codex_lines))
		card += codex_lines
	card += "</div>"
	to_chat(user, jointext(card, null), handle_whitespace = FALSE)


/proc/ecscamera(mob/living/carbon/human/user, atom/A)
	if(istype(user, /mob/living/carbon/human))
		var/mob/living/carbon/human/M = user
		if(M.internal_organs_by_name[BP_EXONET])
			var/obj/item/organ/internal/ecs/ecs = M.internal_organs_by_name[BP_EXONET]
			if(ecs.computer.in_camera_mode)
				ecs.computer.hard_drive.create_file(ecs.computer.camera.captureimagecomputer(A, usr))
				to_chat(usr, SPAN_NOTICE("You took a photo of \the [A]."))
//[/SIERRA-ADD]

/mob/proc/ForensicsExamination(atom/A, distance, is_adjacent)
	if (!(get_skill_value(SKILL_FORENSICS) >= SKILL_EXPERIENCED && distance <= (get_skill_value(SKILL_FORENSICS) - SKILL_TRAINED)))
		return

	var/clue = FALSE
	if (LAZYLEN(A.suit_fibers))
		to_chat(src, SPAN_NOTICE("You notice some fibers embedded in \the [A]."))
		clue = TRUE
	if (LAZYLEN(A.fingerprints))
		to_chat(src, SPAN_NOTICE("You notice a partial print on \the [A]."))
		clue = TRUE
	if (LAZYLEN(A.gunshot_residue))
		GunshotResidueExamination(A)
		clue = TRUE
	// Noticing wiped blood is a bit harder
	if ((get_skill_value(SKILL_FORENSICS) >= SKILL_MASTER) && LAZYLEN(A.blood_DNA))
		to_chat(src, SPAN_WARNING("You notice faint blood traces on \the [A]."))
		clue = TRUE
	if (clue && has_client_color(/datum/client_color/noir))
		playsound_local(null, pick('sound/effects/clue1.ogg','sound/effects/clue2.ogg'), 60, is_global = TRUE)


/mob/proc/GunshotResidueExamination(atom/A)
	to_chat(src, SPAN_NOTICE("You notice a faint acrid smell coming from \the [A]."))

/mob/living/GunshotResidueExamination(atom/A)
	if (isSynthetic())
		to_chat(src, SPAN_NOTICE("You notice faint black residue on \the [A]."))
	else
		to_chat(src, SPAN_NOTICE("You notice a faint acrid smell coming from \the [A]."))

/mob/living/silicon/GunshotResidueExamination(atom/A)
	to_chat(src, SPAN_NOTICE("You notice faint black residue on \the [A]."))
