/datum/admins
	var/href_token

/datum/admins/New(initial_rank, initial_rights, ckey)
	href_token = GenerateHrefToken()
	return ..()

/datum/admins/VV_hidden()
	return ..() + list("href_token")

/**
 * Generates a 40-character hexadecimal token from multiple PRNG samples and server timing entropy.
 */
/proc/GenerateHrefToken()
	var/static/token_counter = 0
	token_counter++
	var/list/entropy = list(
		"[world.realtime]",
		"[world.timeofday]",
		"[world.tick_usage]",
		"[token_counter]"
	)
	for(var/i in 1 to 16)
		entropy += "[rand(1, 999999999)]"
	return sha1(jointext(entropy, ":"))

/**
 * Returns the round-global href token stored in proc-static memory so it is inaccessible via VV/SDQL.
 */
/proc/_GetGlobalHrefToken()
	var/static/global_href_token
	if(!global_href_token)
		global_href_token = GenerateHrefToken()
	return global_href_token

/**
 * Returns the raw href token string for the current admin client, or the round-global token.
 */
/proc/HrefTokenRaw(force_global = FALSE)
	if(!force_global)
		var/client/C = usr?.client
		if(C?.holder?.href_token)
			return C.holder.href_token
	return _GetGlobalHrefToken()

/**
 * Returns a query parameter fragment "href_token=<token>" for admin links.
 */
/proc/HrefToken(force_global = FALSE)
	return "[HREF_TOKEN_PARAM]=[HrefTokenRaw(force_global)]"

/**
 * Returns a hidden HTML input element containing the href token for GET forms.
 */
/proc/HrefTokenFormField(force_global = FALSE)
	return "<input type='hidden' name='[HREF_TOKEN_PARAM]' value='[HrefTokenRaw(force_global)]'>"

/**
 * Validates that href_list carries either the calling admin's token or the round-global token.
 */
/proc/CheckAdminHref(href, list/href_list)
	if(!islist(href_list))
		return FALSE
	var/auth = href_list[HREF_TOKEN_PARAM]
	if(!istext(auth) || !length(auth))
		return FALSE
	var/admin_token = usr?.client?.holder?.href_token
	return (admin_token && auth == admin_token) || (auth == _GetGlobalHrefToken())

/**
 * Redacts href_token values from href strings before writing to logs or admin alerts.
 */
/proc/RedactHrefToken(href)
	if(!istext(href) || !length(href))
		return ""
	var/static/regex/redact_pattern = regex("href_token=\[^;&'\"\\s\]+", "gi")
	return redact_pattern.Replace(href, "href_token=\[REDACTED\]")
