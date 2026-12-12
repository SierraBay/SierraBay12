/proc/tgui_patient_monitoring_data(mob/living/carbon/human/victim, detailed = TRUE)
	var/list/data = list()
	if(!victim)
		data["victim"] = null
		return data

	data["victim"] = list("name" = victim.name)

	var/obj/item/organ/internal/heart/heart = victim.internal_organs_by_name[BP_HEART]
	if(istype(heart))
		if(BP_IS_ROBOTIC(heart))
			if(heart.is_working())
				data["cardiac_rhythm"] = "Continuous Flow"
				data["bpm"] = 0
				data["rhythm_is_safe"] = TRUE
				data["cardiac_status"] = "Steady Whirr"
			else
				data["cardiac_rhythm"] = RHYTHM_ASYSTOLE
				data["bpm"] = 0
				data["rhythm_is_safe"] = FALSE
				data["cardiac_status"] = "Pump Failure"
			data["infarct_progress"] = 0
		else
			data["cardiac_rhythm"] = heart.cardiac_rhythm
			data["bpm"] = victim.get_pulse_as_number()
			data["rhythm_is_safe"] = !!RHYTHM_HAS_PULSE(heart.cardiac_rhythm)
			data["infarct_progress"] = heart.infarct_progress || 0
			if(heart.cardiac_rhythm == RHYTHM_NSR)
				data["cardiac_status"] = "Normal"
			else
				data["cardiac_status"] = heart.cardiac_rhythm
	else
		data["cardiac_rhythm"] = RHYTHM_ASYSTOLE
		data["bpm"] = 0
		data["rhythm_is_safe"] = FALSE
		data["infarct_progress"] = 0
		data["cardiac_status"] = "No Heartbeat"

	data["blood_pressure"] = victim.get_blood_pressure()
	var/oxy = victim.get_blood_oxygenation()
	data["oxygenation"] = round(oxy, 0.1)

	if(victim.get_blood_volume() <= 70)
		data["bp_status"] = "danger"
	else
		data["bp_status"] = ""

	if(oxy < BLOOD_VOLUME_SURVIVE)
		data["oxy_status"] = "danger"
	else if(oxy < BLOOD_VOLUME_OKAY)
		data["oxy_status"] = "warning"
	else
		data["oxy_status"] = "normal-pulse"

	data["temperature"] = round(victim.bodytemperature - T0C, 0.1)

	var/breathing = "none"
	var/breath_status = "danger"
	var/obj/item/organ/internal/lungs/lungs = victim.internal_organs_by_name[BP_LUNGS]
	if(istype(lungs) && !(victim.status_flags & FAKEDEATH))
		if(lungs.breath_fail_ratio < 0.3)
			breathing = "normal"
			breath_status = "normal-pulse"
		else if(lungs.breath_fail_ratio < 1)
			breathing = "shallow"
			breath_status = "warning"
	data["breathing"] = breathing
	data["breath_status"] = breath_status

	var/brain_activity = "none"
	var/brain_status = "danger"
	var/obj/item/organ/internal/brain/brain = victim.internal_organs_by_name[BP_BRAIN]
	if(istype(brain) && !victim.is_dead())
		switch(brain.get_current_damage_threshold())
			if(0)
				brain_activity = "normal"
				brain_status = ""
			if(1 to 2)
				brain_activity = "minor damage"
				brain_status = "warning"
			if(3 to 5)
				brain_activity = "weak"
				brain_status = "danger"
			if(6 to 8)
				brain_activity = "extremely weak"
				brain_status = "danger"
			if(9 to INFINITY)
				brain_activity = "fading"
				brain_status = "danger"
	data["brain_activity"] = brain_activity
	data["brain_status"] = brain_status

	var/list/injuries = list()
	if(detailed)
		for(var/name in victim.organs_by_name)
			var/obj/item/organ/external/organ = victim.organs_by_name[name]
			if(!organ)
				continue
			if(GET_FLAGS(organ.status, ORGAN_BROKEN | ORGAN_ARTERY_CUT))
				var/list/issues = list()
				if(GET_FLAGS(organ.status, ORGAN_BROKEN))
					issues += "Fracture."
				if(GET_FLAGS(organ.status, ORGAN_ARTERY_CUT))
					issues += "Arterial bleed."
				injuries += list(list(
					"limb" = organ.name,
					"issue" = jointext(issues, " "),
				))
	data["injuries"] = injuries
	data["detailed"] = !!detailed

	return data

/obj/machinery/computer/operating/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/computer/operating/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/computer/operating/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "PatientMonitoringConsole", "Patient Monitoring Console")
		ui.open()

/obj/machinery/computer/operating/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	if(table && table.check_victim())
		victim = table.victim
	else
		victim = null

	var/list/data = tgui_patient_monitoring_data(victim, TRUE)
	data["connected_table"] = !!table
	data["supports_controls"] = FALSE
	return data

/obj/machinery/computer/operating/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	return FALSE
