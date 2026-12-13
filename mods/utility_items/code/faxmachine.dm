/obj/machinery/photocopier/faxmachine
	var/is_centcom = FALSE // Determines if the fax is intended for admin use. If so, ignores all restrictions on receiving messages, and will notify admins when a fax is received.
	var/tag_radio = null // Для уведомления на частоте.
	/// World time when this machine may send its next fax.
	var/next_fax_send = 0

/obj/machinery/photocopier/faxmachine/proc/get_fax_cooldown()
	return max(0, ceil((next_fax_send - world.time) / (1 SECOND)))

/obj/machinery/photocopier/faxmachine/proc/try_start_fax_send(mob/user)
	if (QDELETED(src) || inoperable())
		to_chat(user, SPAN_WARNING("The fax machine is unavailable."))
		return FALSE
	var/seconds_left = get_fax_cooldown()
	if (seconds_left)
		to_chat(user, SPAN_WARNING("\The [src] is recharging. Try again in [seconds_left] seconds."))
		return FALSE

	next_fax_send = world.time + (30 SECONDS)
	use_power_oneoff(active_power_usage)
	return TRUE

/obj/machinery/photocopier/faxmachine/can_receive_fax()
	if(is_centcom == TRUE)
		return TRUE
	. = ..()

/obj/machinery/photocopier/faxmachine/recievefax(obj/item/incoming, origin_department = "Unknown")
	. = ..()
	if (incoming)
		if(!tag_radio)
			return
		var/fax_message = "На [name] прибыло новое уведомление"
		GLOB.global_headset.autosay(fax_message, "Automated Fax System", tag_radio)
		return
