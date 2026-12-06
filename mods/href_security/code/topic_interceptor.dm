/client
	var/tmp/last_href_security_alert = -100
	var/tmp/suppressed_href_security_alerts = 0

/**
 * Logs a blocked href/Topic attempt with redacted tokens and alerts admins with anti-flood throttling.
 */
/client/proc/report_topic_exploit(reason, href, notify_caller = FALSE)
	var/raw_href = RedactHrefToken("[href]")
	var/safe_href = html_encode(raw_href)
	log_admin("HREF SECURITY ([reason]): [key_name(src)] | href: [raw_href]")
	to_world_log("HREF SECURITY ([reason]): [key_name(src)] | href: [raw_href]")

	if(world.time < last_href_security_alert + 5 SECONDS)
		suppressed_href_security_alerts++
		if(notify_caller)
			to_chat(src, SPAN_DANGER("Security Warning: Blocked a suspicious or unsigned Topic call ([reason]). Execution was aborted."))
		return

	var/suffix = ""
	if(suppressed_href_security_alerts > 0)
		suffix = " (+[suppressed_href_security_alerts] similar blocked calls)"
		suppressed_href_security_alerts = 0
	last_href_security_alert = world.time

	message_admins(SPAN_DANGER("HREF SECURITY BLOCKED ([reason]): [key_name_admin(src)][suffix] - <code>[safe_href]</code>"))
	if(notify_caller)
		to_chat(src, SPAN_DANGER("Security Warning: Blocked a suspicious or unsigned Topic call ([reason]). Execution was aborted."))

/**
 * Detects raw, URL-encoded, and double-URL-encoded XSS/HTML injection payloads inside an href string.
 */
/proc/detect_topic_xss_payload(href)
	if(!istext(href) || !length(href))
		return null

	var/static/list/xss_patterns = list(
		"<script",
		"javascript:",
		"vbscript:",
		"<iframe",
		"<object",
		"<embed",
		"<svg",
		"onerror=",
		"onload=",
		"onmouseover=",
		"onfocus="
	)

	var/raw_lower = lowertext(href)
	var/decoded_once = url_decode(href)
	var/once_lower = istext(decoded_once) ? lowertext(decoded_once) : raw_lower
	var/decoded_twice = istext(decoded_once) ? url_decode(decoded_once) : ""
	var/twice_lower = istext(decoded_twice) ? lowertext(decoded_twice) : once_lower

	for(var/pattern as anything in xss_patterns)
		if(findtext(raw_lower, pattern) || findtext(once_lower, pattern) || findtext(twice_lower, pattern))
			return pattern
	return null

/**
 * Returns TRUE only for a clean windowclose Topic call ("close=1" with no extra parameters).
 */
/proc/is_pure_window_close(href, list/href_list)
	return href == "close=1" && islist(href_list) && length(href_list) == 1 && href_list["close"] == "1"

/**
 * Returns TRUE if target is an admin/debug datum whose Topic() must never be invoked by non-admins.
 */
/proc/is_restricted_admin_topic_datum(datum/target, list/href_list)
	if(!istype(target))
		return FALSE

	if(istype(target, /datum/controller/subsystem/processing/anom))
		if(islist(href_list) && href_list["output_roundend_data"])
			for(var/key in href_list)
				if(key != "src" && key != "output_roundend_data")
					return TRUE
			return FALSE
		return TRUE

	var/static/list/restricted_types = list(
		/datum/admin_secret_item,
		/attack_filter,
		/datum/build_mode,
		/datum/error_viewer,
		/datum/virus2_editor,
		/datum/game_mode,
		/datum/controller/subsystem/event,
		/datum/rnd_mission_debug_panel,
		/datum/psi_admin_panel,
		/datum/leviathan_panel,
		/datum/hivemind_panel,
		/datum/nano_module/skill_ui/admin,
		/datum/nano_module/xenopanel
	)

	for(var/restricted_type in restricted_types)
		if(istype(target, restricted_type))
			return TRUE
	return FALSE

/**
 * Central /client/Topic() security gate. Returns TRUE if the Topic call is allowed, FALSE to abort it.
 */
/client/proc/verify_client_topic(href, list/href_list, datum/hsrc)
	var/xss_match = detect_topic_xss_payload(href)
	if(xss_match)
		report_topic_exploit("XSS/HTML payload '[xss_match]'", href, TRUE)
		return FALSE

	if(istype(hsrc, /client) && hsrc != src)
		report_topic_exploit("Foreign /client target", href, TRUE)
		return FALSE

	if(istype(hsrc, /datum/chatOutput))
		var/datum/chatOutput/co = hsrc
		if(co.owner != src)
			report_topic_exploit("Foreign chatOutput target", href, TRUE)
			return FALSE

	if(istype(hsrc, /datum/preferences) && hsrc != prefs && !check_rights(R_ADMIN, FALSE, src))
		report_topic_exploit("Foreign preferences target", href, TRUE)
		return FALSE

	var/pure_close = is_pure_window_close(href, href_list)
	var/is_admin_route = (href_list["_src_"] == "holder") || (href_list["_src_"] == "vars") || ("SDQL_select" in href_list) || (istype(hsrc, /datum/admins) && !pure_close)
	if(is_admin_route)
		if(!holder || !check_rights(0, FALSE, src) || (istype(hsrc, /datum/admins) && hsrc != holder))
			report_topic_exploit("Unauthorized admin Topic access", href, TRUE)
			return FALSE
		if(!CheckAdminHref(href, href_list))
			report_topic_exploit("Missing or invalid HrefToken (possible Href Injection)", href, TRUE)
			return FALSE

	if(!pure_close && hsrc && is_restricted_admin_topic_datum(hsrc, href_list) && (!holder || !check_rights(0, FALSE, src)))
		report_topic_exploit("Unauthorized access to admin datum [hsrc.type]", href, TRUE)
		return FALSE

	return TRUE
