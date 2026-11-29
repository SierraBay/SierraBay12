#define SERVER_LOG_ROOT "data/logs/"

/// Require a canonical relative log path on both Windows and Linux.
/proc/is_server_log_path(path)
	if(!istext(path))
		return FALSE
	var/static/regex/log_path = regex(@{"^data/logs/(?:[^/\\:\x00-\x1f\x7f<>"|?*]+(?<![. ])(?:/|$))*$"})
	return log_path.Find(path) && log_path.match == path

/proc/is_server_log_file(path)
	var/static/regex/log_extension = regex(@"\.(?:txt|log|htm)$", "i")
	return is_server_log_path(path) && !!log_extension.Find(path)

/client/proc/can_download_server_logs(datum/admins/requesting_holder)
	if(usr?.client != src || !requesting_holder || holder != requesting_holder || holder.owner != src || admin_datums[ckey] != holder)
		return FALSE
	return check_rights(R_ADMIN|R_DEBUG, FALSE, src)

/client/proc/getserverlog()
	set name = "Get Server Logs"
	set desc = "Fetch logfiles from data/logs"
	set category = "Admin"
	var/datum/admins/requesting_holder = holder
	if(!can_download_server_logs(requesting_holder))
		return

	var/path = browse_files(requesting_holder)
	if(!can_download_server_logs(requesting_holder) || !is_server_log_file(path) || !fexists(path))
		return

	if(file_spam_check())
		return

	message_admins("[key_name_admin(src)] accessed file: [html_encode(path)]")
	log_admin("[ckey] accessed file: [json_encode(path)]")
	to_target(src, ftp(file(path)))
	to_chat(src, "Attempting to send file, this may take a fair few minutes if the file is very large.")
	return

/// Browse one directory at a time and only return an offered log file.
/client/proc/browse_files(datum/admins/requesting_holder)
	if(!can_download_server_logs(requesting_holder))
		return
	var/path = SERVER_LOG_ROOT
	for(var/i in 1 to 10)
		var/list/choices = list()
		for(var/entry in flist(path))
			var/slash = findtext(entry, "/")
			if(slash && slash != length(entry))
				continue
			var/candidate = "[path][entry]"
			if(slash ? is_server_log_path(candidate) : is_server_log_file(candidate))
				choices += entry
		choices = sortList(choices)
		if(path != SERVER_LOG_ROOT)
			choices.Insert(1, "/")
		if(!length(choices))
			to_chat(src, SPAN_WARNING("No log files are available."))
			return

		var/choice = input(src, "Choose a file to access:", "Download", null) as null|anything in choices
		if(!can_download_server_logs(requesting_holder) || !(choice in choices))
			return
		if(choice == "/")
			path = SERVER_LOG_ROOT
			continue
		path += choice
		if(!text_ends_with(choice, "/"))
			return path

#undef SERVER_LOG_ROOT

#define FTPDELAY 200	//200 tick delay to discourage spam
/*	This proc is a failsafe to prevent spamming of file requests.
	It is just a timer that only permits a download every [FTPDELAY] ticks.
	This can be changed by modifying FTPDELAY's value above.

	PLEASE USE RESPONSIBLY, Some log files canr each sizes of 4MB!	*/
var/global/fileaccess_timer = 0
/client/proc/file_spam_check()
	var/time_to_wait = fileaccess_timer - world.time
	if(time_to_wait > 0)
		to_chat(src, "<font color='red'>Error: file_spam_check(): Spam. Please wait [round(time_to_wait/10)] seconds.</font>")
		return 1
	fileaccess_timer = world.time + FTPDELAY
	return 0
#undef FTPDELAY
