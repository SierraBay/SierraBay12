/datum/computer_file/program/chatclient
	filename = "ntnrc_client"
	filedesc = "NTNet Relay Chat Client"
	program_icon_state = "command"
	program_key_state = "med_key"
	program_menu_icon = "comment"
	extended_desc = "This program allows communication over NTNRC network"
	size = 2
	processing_size = 0
	requires_ntnet = TRUE
	requires_ntnet_feature = NTNET_COMMUNICATION
	network_destination = "NTNRC server"
	ui_header = "ntnrc_idle.gif"
	available_on_ntnet = TRUE
	nanomodule_path = /datum/nano_module/program/computer_chatclient
	/// Last message seen while the program was active
	var/last_message
	var/username
	var/datum/ntnet_conversation/channel = null
	/// Administrator mode (invisible to other users + bypasses passwords)
	var/netadmin_mode = FALSE
	/// Mutes notifications
	var/muted = FALSE
	usage_flags = PROGRAM_ALL

/datum/computer_file/program/chatclient/New()
	..()
	username = "DefaultUser[rand(100, 999)]"

/datum/computer_file/program/chatclient/Destroy()
	leave_channel()
	return ..()

// [SIERRA-EDIT] The TGUI interface and actions are in the modular override.
/datum/nano_module/program/computer_chatclient
	name = "NTNet Relay Chat Client"

/datum/computer_file/program/chatclient/process_tick()
	..()
	if(QDELETED(channel) || !(channel.source_z in reachable_chat_levels()))
		leave_channel()
	if(program_state == PROGRAM_STATE_ACTIVE)
		last_message = channel?.message_count
	ui_header = channel && last_message != channel.message_count ? "ntnrc_new.gif" : "ntnrc_idle.gif"

/datum/computer_file/program/chatclient/on_shutdown(forced = FALSE)
	leave_channel()
	netadmin_mode = FALSE
	return ..()

/datum/computer_file/program/chatclient/proc/reachable_chat_levels()
	var/z = get_z(computer?.get_physical_host())
	if(!z || !ntnet_global || !computer.get_ntnet_status() || !computer.get_ntnet_capability(requires_ntnet_feature))
		return null
	return GetConnectedZlevels(z)

/datum/computer_file/program/chatclient/proc/leave_channel()
	if(!QDELETED(channel) && (src in channel.clients))
		channel.remove_client(src)
		ntnrc_alert("A user has left your channel.")
	channel = null
	last_message = null

/datum/computer_file/program/chatclient/proc/ntnrc_alert(message)
	for(var/datum/computer_file/program/chatclient/client as anything in channel?.clients)
		if(client == src || client.muted)
			continue
		client.computer.visible_notification(SPAN_NOTICE(message))
		client.computer.audible_notification("sound/machines/ping.ogg")
