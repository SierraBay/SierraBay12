//Used to process objects. Fires once every second.

SUBSYSTEM_DEF(processing)
	name = "Processing"
	priority = SS_PRIORITY_PROCESSING
	flags = SS_BACKGROUND|SS_POST_FIRE_TIMING|SS_NO_INIT
	wait = 1 SECOND

	var/list/processing = list()
	var/list/current_run = list()
	var/process_proc = TYPE_PROC_REF(/datum, Process)

	var/debug_last_thing
	var/debug_original_process_proc // initial() does not work with procs


/datum/controller/subsystem/processing/UpdateStat(time)
	if (PreventUpdateStat(time))
		return ..()
	..("Queue [length(processing)]")


// [SIERRA-EDIT] - Skip empty passes and use direct dispatch in the common loop.
/datum/controller/subsystem/processing/fire(resumed)
	var/list/run = current_run
	if (!resumed)
		if (!length(processing))
			if (length(run))
				run.Cut()
			return
		run = processing.Copy()
		current_run = run
	var/last_index = length(run)
	if (!last_index)
		return

	var/wait = src.wait
	var/times_fired = src.times_fired
	if (process_proc != TYPE_PROC_REF(/datum, Process))
		process_custom_run(run, wait, times_fired)
		return

	for (var/i = last_index to 1 step -1)
		var/datum/thing = run[i]
		if (QDELETED(thing) || thing.Process(wait, times_fired, src) == PROCESS_KILL)
			if (thing)
				thing.is_processing = null
			processing -= thing
		if (TICK_CHECK || state != SS_RUNNING)
			pause()
			run.Cut(i)
			return
	run.Cut()

/datum/controller/subsystem/processing/proc/process_custom_run(list/run, wait, times_fired)
	for (var/i = length(run) to 1 step -1)
		var/datum/thing = run[i]
		if(QDELETED(thing) || (call(thing, process_proc)(wait, times_fired, src) == PROCESS_KILL))
			if(thing)
				thing.is_processing = null
			processing -= thing
		if (MC_TICK_CHECK)
			run.Cut(i)
			return
	run.Cut()
// [/SIERRA-EDIT]

/datum/controller/subsystem/processing/proc/toggle_debug()
	if(!check_rights(R_DEBUG))
		return

	if(debug_original_process_proc)
		process_proc = debug_original_process_proc
		debug_original_process_proc = null
	else
		debug_original_process_proc	= process_proc
		process_proc = TYPE_PROC_REF(/datum, DebugSubsystemProcess)

	to_chat(usr, "[name] - Debug mode [debug_original_process_proc ? "en" : "dis"]abled")

/datum/controller/subsystem/processing/Recover(datum/controller/subsystem/processing/P)
	processing = P.processing

/datum/controller/subsystem/processing/VV_static()
	return ..() + list("processing", "current_run", "process_proc", "debug_last_thing", "debug_original_process_proc")

/datum/proc/DebugSubsystemProcess(wait, times_fired, datum/controller/subsystem/processing/subsystem)
	subsystem.debug_last_thing = src
	var/start_tick = world.time
	var/start_tick_usage = world.tick_usage
	. = call(src, subsystem.debug_original_process_proc)(wait, times_fired)

	var/tick_time = world.time - start_tick
	var/tick_use_limit = world.tick_usage - start_tick_usage - 100 // Current tick use - starting tick use - 100% (a full tick excess)
	if(tick_time > 0)
		crash_with("[log_info_line(subsystem.debug_last_thing)] slept during processing. Spent [tick_time] tick\s.")
	if(tick_use_limit > 0)
		crash_with("[log_info_line(subsystem.debug_last_thing)] took longer than a tick to process. Exceeded with [tick_use_limit]%")
