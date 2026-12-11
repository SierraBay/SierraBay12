// Disable legacy security programs from NTNet and redirect/block legacy UIs so they cannot bypass SecMate.

/datum/computer_file/program/digitalwarrant
	available_on_ntnet = FALSE

/datum/computer_file/program/forceauthorization
	available_on_ntnet = FALSE

/datum/computer_file/program/punishment_log
	available_on_ntnet = FALSE

/datum/nano_module/program/digitalwarrant/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	to_chat(user, SPAN_WARNING("Warrant Assistant has been retired. Please use SecMate."))

/datum/nano_module/program/digitalwarrant/Topic(href, href_list)
	return TRUE

/datum/nano_module/program/forceauthorization/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	to_chat(user, SPAN_WARNING("Use of Force Authorization Manager has been retired. Please use SecMate."))

/datum/nano_module/program/forceauthorization/Topic(href, href_list)
	return TRUE

/datum/nano_module/program/punishment_log/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	to_chat(user, SPAN_WARNING("Case Dossier has been retired. Please use SecMate."))

/datum/nano_module/program/punishment_log/Topic(href, href_list)
	return TRUE

// Migrate console presets to SecMate.
/obj/machinery/computer/modular/preset/cardslot/command_sec
	default_software = list(
		/datum/computer_file/program/comm,
		/datum/computer_file/program/camera_monitor,
		/datum/computer_file/program/email_client,
		/datum/computer_file/program/records,
		/datum/computer_file/program/docking,
		/datum/computer_file/program/wordprocessor,
		/datum/computer_file/program/secmate,
		/datum/computer_file/program/munitions,
	)

/obj/machinery/computer/modular/preset/security
	default_software = list(
		/datum/computer_file/program/secmate,
		/datum/computer_file/program/camera_monitor,
		/datum/computer_file/program/records,
		/datum/computer_file/program/wordprocessor,
	)

/obj/machinery/computer/modular/preset/full/ert
	default_software = list(
		/datum/computer_file/program/comm,
		/datum/computer_file/program/camera_monitor/ert,
		/datum/computer_file/program/alarm_monitor,
		/datum/computer_file/program/docking,
		/datum/computer_file/program/suit_sensors,
		/datum/computer_file/program/secmate,
		/datum/computer_file/program/records,
		/datum/computer_file/program/atmos_control,
		/datum/computer_file/program/rcon_console,
		/datum/computer_file/program/shields_monitor,
		/datum/computer_file/program/ntnetmonitor,
		/datum/computer_file/program/card_mod,
	)

// Migrate security and forensic robot modules to SecMate.
/obj/item/robot_module/security
	subsystems = list(
		/datum/nano_module/program/crew_monitor,
		/datum/nano_module/program/secmate,
	)

/obj/item/robot_module/flying/forensics
	subsystems = list(
		/datum/nano_module/program/crew_monitor,
		/datum/nano_module/program/secmate,
		/datum/nano_module/program/records,
	)

// Migrate job spawn software to SecMate.
/datum/job/hos
	software_on_spawn = list(
		/datum/computer_file/program/comm,
		/datum/computer_file/program/secmate,
		/datum/computer_file/program/camera_monitor,
		/datum/computer_file/program/reports,
	)

/datum/job/iso
	software_on_spawn = list(
		/datum/computer_file/program/secmate,
		/datum/computer_file/program/reports,
	)

/datum/job/warden
	software_on_spawn = list(
		/datum/computer_file/program/secmate,
		/datum/computer_file/program/camera_monitor,
	)

/datum/job/detective
	software_on_spawn = list(
		/datum/computer_file/program/secmate,
		/datum/computer_file/program/camera_monitor,
	)

/datum/job/officer
	software_on_spawn = list(
		/datum/computer_file/program/secmate,
		/datum/computer_file/program/camera_monitor,
	)

/datum/job/security_mech_pilot
	software_on_spawn = list(
		/datum/computer_file/program/secmate,
		/datum/computer_file/program/camera_monitor,
	)
