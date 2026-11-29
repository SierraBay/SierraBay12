/datum/admin_secret_item/admin_secret/admin_logs
	name = "Admin Logs"

/datum/admin_secret_item/admin_secret/admin_logs/execute(mob/user)
	. = ..()
	if(!.)
		return
	var/dat = "<b>Admin Log</b><hr>"
	if(length(GLOB.admin_log))
		dat += "<pre style='white-space: pre-wrap'>[html_encode(jointext(GLOB.admin_log, "\n"))]</pre>"
	else
		dat += "No-one has done anything this round!"
	show_browser(user, dat, "window=admin_log")
