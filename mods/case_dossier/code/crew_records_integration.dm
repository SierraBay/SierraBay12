/datum/computer_file/report/crew_record/generate_nano_data(list/given_access)
	. = ..()
	.["can_view_violations"] = given_access && (access_security_records in given_access)
	.["violations"] = list()
	if(!.["can_view_violations"])
		return

	var/record_name = html_decode(get_name())
	for(var/datum/computer_file/data/punishment/P in GLOB.all_punishments)
		if(html_decode(P.fields["offender_name"]) != record_name)
			continue
		.["violations"] += list(list(
			"type" = P.fields["type"],
			"charges" = P.fields["charges"],
			"status" = P.status,
			"authorized_by" = P.fields["authorized_by"],
			"issued" = P.fields["issued"]
		))
