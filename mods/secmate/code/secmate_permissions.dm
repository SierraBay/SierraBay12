/proc/secmate_get_operator_identity(mob/user)
	var/list/result = list(
		"name" = "Unknown",
		"job" = "(Unknown)",
		"signature" = "Unknown - (Unknown)",
		"has_id" = FALSE,
		"is_silicon" = FALSE,
		"access" = list(),
	)
	if(!istype(user))
		return result

	if(issilicon(user))
		var/mob/living/silicon/S = user
		if(S.stat || (S.ckey && !S.client))
			return result
		var/list/silicon_access = S.GetAccess() || list()
		var/op_name = S.real_name || S.name || "Synthetic Unit"
		var/op_job = isAI(S) ? "AI" : "Cyborg"
		result["name"] = op_name
		result["job"] = op_job
		result["signature"] = "[op_name] - [op_job]"
		result["has_id"] = TRUE
		result["is_silicon"] = TRUE
		result["access"] = silicon_access
		return result

	var/obj/item/card/id/I = user.GetIdCard()
	if(!istype(I) || !I.registered_name)
		return result

	var/job_title = I.assignment ? I.assignment : "(Unknown)"
	result["name"] = I.registered_name
	result["job"] = job_title
	result["signature"] = "[I.registered_name] - [job_title]"
	result["has_id"] = TRUE
	result["access"] = I.access ? I.access.Copy() : list()
	return result

/proc/secmate_user_has_access(mob/user, required_access, obj/computer = null)
	if(!istype(user) || !required_access)
		return FALSE
	if(isghost(user) && check_rights(R_ADMIN, FALSE, user))
		return TRUE
	var/list/identity = secmate_get_operator_identity(user)
	if(identity["has_id"] && (required_access in identity["access"]))
		return TRUE
	if(computer)
		var/datum/extension/interactive/ntos/os = get_extension(computer, /datum/extension/interactive/ntos)
		if(os && os.emagged() && (required_access == access_security || required_access == access_security_records))
			return TRUE
	return FALSE

/proc/secmate_can_edit_security(mob/user, obj/computer = null)
	return secmate_user_has_access(user, access_security, computer)

/proc/secmate_can_view_records(mob/user, obj/computer = null)
	return secmate_user_has_access(user, access_security_records, computer) || secmate_user_has_access(user, access_security, computer)

/proc/secmate_can_sync_criminal_status(mob/user, obj/computer = null)
	return secmate_user_has_access(user, access_brig, computer)

/proc/secmate_can_grant_warrant_access(mob/user, list/target_access)
	if(!istype(user) || !islist(target_access))
		return FALSE
	var/list/identity = secmate_get_operator_identity(user)
	if(!identity["has_id"])
		return FALSE
	var/list/user_access = identity["access"]
	if(!(access_change_ids in user_access))
		return FALSE
	if(length(difflist(target_access, user_access)))
		return FALSE
	return TRUE

/proc/secmate_device_supports_force_auth(obj/computer, mob/user = null)
	if(!computer)
		return FALSE
	var/datum/extension/interactive/ntos/os = get_extension(computer, /datum/extension/interactive/ntos)
	if(!os)
		return FALSE
	var/hw_flag = os.get_hardware_flag()
	if(hw_flag & (PROGRAM_CONSOLE | PROGRAM_LAPTOP))
		return TRUE
	if((hw_flag & PROGRAM_TELESCREEN) && isAI(user))
		return TRUE
	return FALSE

/proc/secmate_can_manage_force_auth(mob/user, obj/computer)
	if(!secmate_device_supports_force_auth(computer, user))
		return FALSE
	return secmate_user_has_access(user, access_armory, computer)

/proc/secmate_build_permissions_payload(mob/user, obj/computer = null)
	var/list/identity = secmate_get_operator_identity(user)
	var/can_edit = secmate_can_edit_security(user, computer)
	var/can_records = secmate_can_view_records(user, computer)
	var/can_brig = secmate_can_sync_criminal_status(user, computer)
	var/can_force = secmate_can_manage_force_auth(user, computer)
	var/can_id_auth = identity["has_id"] && (access_change_ids in identity["access"])
	return list(
		"operator_name" = identity["name"],
		"operator_job" = identity["job"],
		"has_id" = !!identity["has_id"],
		"can_edit_security" = !!can_edit,
		"can_view_cases" = !!can_records,
		"can_view_personnel" = !!can_records,
		"can_authorize_warrant" = !!can_edit,
		"can_grant_warrant_access" = !!can_id_auth,
		"can_sync_criminal_status" = !!can_brig,
		"can_manage_force_auth" = !!can_force,
		"force_auth_device_ok" = !!secmate_device_supports_force_auth(computer, user),
	)
