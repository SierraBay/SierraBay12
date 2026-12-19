/datum/computer_file/program/rnd_console/robotics_console
	filename      = "robofab_console"
	filedesc      = "Robotics Design Console"
	extended_desc = "Robotics fabrication management software. Provides access to robotics/mech design catalogs, syncing, and corporate unlock purchases."
	nanomodule_path = /datum/nano_module/program/rnd_console/robotics_console
	required_access = access_robotics
	program_icon_state = "research"
	program_key_state = "tech_key"
	size = 8
	tgui_interface = "NtosDesignConsole"

/datum/computer_file/program/rnd_console/biomech_console
	filename      = "augfab_console"
	filedesc      = "Augmentation Design Console"
	extended_desc = "Biomechanical fabrication management software. Provides access to augments design catalogs, syncing, and corporate unlock purchases."
	nanomodule_path = /datum/nano_module/program/rnd_console/robotics_console/biomech
	required_access = access_biomech
	program_icon_state = "research"
	program_key_state = "tech_key"
	size = 8
	tgui_interface = "NtosDesignConsole"

/datum/computer_file/program/rnd_console/public_console
	filename      = "pubdes_console"
	filedesc      = "Common Design Console"
	extended_desc = "Public design repository access. Provides public network access to published design files."
	nanomodule_path = /datum/nano_module/program/rnd_console/robotics_console/public
	required_access = null
	program_icon_state = "research"
	program_key_state = "tech_key"
	size = 8
	tgui_interface = "NtosDesignConsole"
