GLOBAL_VAR(auxtools_profiling_active)

/hook/startup/proc/register_auxtools_profiler_verb()
	admin_verbs_debug += /client/proc/auxtools_profile_verb
	return 1

/client/proc/auxtools_profile_verb()
	set name = "Auxtools Profile"
	set desc = "Run auxtools instruction-level profiler in the background and save an HTML report."
	set category = "Debug"

	if(!check_rights(R_DEBUG))
		return

	if(GLOB.auxtools_profiling_active)
		to_chat(src, SPAN_WARNING("An auxtools profiling session is already running."))
		return

	var/duration = input(src, "Duration in seconds (1-60):", "Auxtools Profile", 10) as num|null
	if(isnull(duration))
		return
	duration = clamp(round(duration), 1, 60)

	var/proc_path = input(src, "Optional proc path (e.g. /mob/living/proc/Life). Leave empty for full world:", "Auxtools Profile", "") as text|null
	if(isnull(proc_path))
		return
	proc_path = trimtext(proc_path)

	if(length(proc_path))
		var/static/regex/proc_path_regex = regex(@"^/[a-zA-Z0-9_/]+$")
		if(!proc_path_regex.Find(proc_path))
			to_chat(src, SPAN_WARNING("Invalid proc path. Must start with '/' and contain only letters, digits, underscores, and '/'."))
			return

	var/confirm = alert(src, "Run auxtools profiler for [duration]s ([proc_path || "full world"])? This may cause brief lag.", "Auxtools Profile", "No", "Yes")
	if(confirm != "Yes")
		return

	if(GLOB.auxtools_profiling_active)
		to_chat(src, SPAN_WARNING("An auxtools profiling session is already running."))
		return

	var/timestamp = time2text(world.realtime, "YYYYMMDD_hhmmss")
	var/report_path = "data/logs/auxtools_profile_[timestamp].htm"
	var/cmd = auxtools_build_profile_command(duration, proc_path, report_path)
	if(!cmd)
		to_chat(src, SPAN_WARNING("Auxtools profiler verb is not supported on this OS."))
		return

	GLOB.auxtools_profiling_active = TRUE
	var/exit_code = shell(cmd)
	if(exit_code != 0)
		GLOB.auxtools_profiling_active = FALSE
		var/fail_msg = "Failed to launch auxtools profiler (shell exit code: [exit_code]). Ensure DreamDaemon runs in -trusted mode."
		log_and_message_admins(fail_msg)
		to_chat(src, SPAN_WARNING(fail_msg))
		return

	log_and_message_admins("started auxtools profiler for [duration]s ([proc_path || "full world"]) -> [report_path]")
	to_chat(src, SPAN_NOTICE("Auxtools profiler started in background for [duration]s. Report will be saved to [report_path]."))
	addtimer(new Callback(GLOBAL_PROC, /proc/auxtools_profile_poll, weakref(src), report_path, 10), (duration + 2) SECONDS)

/proc/auxtools_build_profile_command(duration, proc_path, report_path)
	var/tmp_path = "[report_path].tmp.htm"
	switch(world.system_type)
		if(UNIX)
			var/proc_arg = length(proc_path) ? " '[proc_path]'" : ""
			var/bin_expr = fexists("mods/auxtools_profiler/bin/linux/auxtools") ? "./mods/auxtools_profiler/bin/linux/auxtools" : "auxtools"
			var/chmod_prefix = (bin_expr != "auxtools") ? "chmod +x '[bin_expr]' 2>/dev/null || true; " : ""
			return "nohup sh -c \"[chmod_prefix][bin_expr] --pid $PPID profile[proc_arg] --for [duration] --html '[tmp_path]' > '[report_path].log' 2>&1 && mv -f '[tmp_path]' '[report_path]'\" >/dev/null 2>&1 &"
		if(MS_WINDOWS)
			var/win_report = replacetext(report_path, "/", "\\")
			var/win_tmp = replacetext(tmp_path, "/", "\\")
			var/proc_arg = length(proc_path) ? " [proc_path]" : ""
			var/win_bin = fexists("mods/auxtools_profiler/bin/win32/auxtools.exe") ? "mods\\auxtools_profiler\\bin\\win32\\auxtools.exe" : "auxtools"
			return "cmd /c start \"\" /B cmd /c \"[win_bin] profile[proc_arg] --for [duration] --html [win_tmp] > [win_report].log 2>&1 && move /Y [win_tmp] [win_report]\""
	return null

/proc/auxtools_profile_poll(weakref/caller_ref, report_path, attempts_left)
	if(fexists(report_path))
		GLOB.auxtools_profiling_active = FALSE
		log_and_message_admins("auxtools profile finished: [report_path]")
		var/client/calling_client = caller_ref?.resolve()
		if(calling_client)
			to_chat(calling_client, SPAN_NOTICE("Auxtools profile ready: [report_path] (download via Get Server Logs or receiving now)."))
			to_target(calling_client, ftp(file(report_path)))
		return

	if(attempts_left > 1)
		addtimer(new Callback(GLOBAL_PROC, /proc/auxtools_profile_poll, caller_ref, report_path, attempts_left - 1), 2 SECONDS)
		return

	GLOB.auxtools_profiling_active = FALSE
	var/err_msg = "auxtools profile timed out waiting for report ([report_path]). Check [report_path].log."
	log_and_message_admins(err_msg)
	var/client/calling_client = caller_ref?.resolve()
	if(calling_client)
		to_chat(calling_client, SPAN_WARNING(err_msg))
