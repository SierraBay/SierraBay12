#define RADIO_WIRE_SIGNAL 1
#define RADIO_WIRE_RECEIVE 2
#define RADIO_WIRE_TRANSMIT 4

/obj/item/device/radio/reset_frequency()
	if(!default_frequency || default_frequency == frequency)
		return
	if(radio_controller)
		set_frequency(default_frequency)
	else
		frequency = default_frequency

/obj/item/device/radio/interact(mob/user)
	if(!user)
		return FALSE
	if(b_stat)
		wires.Interact(user)
	else
		tgui_interact(user)
	return TRUE

/obj/item/device/radio/tgui_status(mob/user, datum/tgui_state/state)
	if(!user?.client)
		return STATUS_CLOSE
	if(!on && !get_cell())
		return STATUS_CLOSE
	return ..()

/obj/item/device/radio/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "Radio", name)
		ui.open()

/obj/item/device/radio/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	var/obj/item/cell/has_cell = get_cell()
	data["has_power"] = power_usage > 0
	data["power"] = !!on
	data["has_cell"] = !!has_cell
	if(has_cell && power_usage > 0)
		data["charge"] = round(has_cell.percent())
	else
		data["charge"] = null

	data["mic_status"] = !!broadcasting
	data["speaker"] = !!listening
	data["mic_cut"] = !!(wires.IsIndexCut(RADIO_WIRE_TRANSMIT) || wires.IsIndexCut(RADIO_WIRE_SIGNAL))
	data["spk_cut"] = !!(wires.IsIndexCut(RADIO_WIRE_RECEIVE) || wires.IsIndexCut(RADIO_WIRE_SIGNAL))
	data["freq"] = format_frequency(frequency)
	data["default_freq"] = default_frequency ? format_frequency(default_frequency) : null
	data["rawfreq"] = num2text(frequency)
	data["min_freq"] = PUBLIC_LOW_FREQ
	data["max_freq"] = PUBLIC_HIGH_FREQ
	data["use_synd_mode"] = !!syndie

	var/list/chanlist = list_channels(user)
	data["channels"] = (islist(chanlist) && length(chanlist)) ? chanlist : list()
	return data

/obj/item/device/radio/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("power")
			TogglePower()
			CouldUseTopic(usr)
			return TRUE
		if("talk")
			ToggleBroadcast()
			CouldUseTopic(usr)
			return TRUE
		if("listen")
			var/chan_name = params["ch_name"]
			if(!chan_name)
				ToggleReception()
			else if(chan_name in channels)
				if(channels[chan_name] & FREQ_LISTENING)
					channels[chan_name] &= ~FREQ_LISTENING
				else
					channels[chan_name] |= FREQ_LISTENING
			CouldUseTopic(usr)
			return TRUE
		if("freq")
			var/delta = text2num(params["delta"])
			if(isnull(delta))
				return FALSE
			var/new_frequency = frequency + delta
			if(new_frequency < PUBLIC_LOW_FREQ || new_frequency > PUBLIC_HIGH_FREQ)
				new_frequency = sanitize_frequency(new_frequency)
			set_frequency(new_frequency)
			CouldUseTopic(usr)
			if(hidden_uplink?.check_trigger(usr, frequency, traitor_frequency))
				SStgui.close_uis(src)
			return TRUE
		if("default_freq")
			reset_frequency()
			CouldUseTopic(usr)
			if(hidden_uplink?.check_trigger(usr, frequency, traitor_frequency))
				SStgui.close_uis(src)
			return TRUE
		if("spec_freq")
			var/freq = params["freq"]
			if(!has_channel_access(usr, freq))
				return FALSE
			set_frequency(text2num(freq))
			CouldUseTopic(usr)
			return TRUE

/obj/item/device/radio/borg/interact(mob/user)
	if(!on)
		return FALSE
	return ..()

/obj/item/device/radio/borg/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	.["has_loudspeaker"] = TRUE
	.["loudspeaker"] = !shut_up
	.["has_subspace"] = TRUE
	.["subspace"] = !!subspace_transmission

/obj/item/device/radio/borg/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("mode")
			var/enable_subspace = text2num(params["mode"])
			if(isnull(enable_subspace))
				return FALSE
			enable_subspace = !!enable_subspace
			if(enable_subspace != !!subspace_transmission)
				subspace_transmission = enable_subspace
				to_chat(usr, SPAN_NOTICE("Subspace Transmission is [subspace_transmission ? "enabled" : "disabled"]"))
				if(!subspace_transmission)
					channels = list()
				else
					recalculateChannels()
			CouldUseTopic(usr)
			return TRUE
		if("shutup")
			var/do_shut_up = text2num(params["shutup"])
			if(isnull(do_shut_up))
				return FALSE
			do_shut_up = !!do_shut_up
			if(do_shut_up != !!shut_up)
				shut_up = do_shut_up
				canhear_range = shut_up ? 0 : 3
				to_chat(usr, SPAN_NOTICE("Loudspeaker [shut_up ? "disabled" : "enabled"]."))
			CouldUseTopic(usr)
			return TRUE

/obj/item/device/radio/exosuit/tgui_host(mob/user)
	return nano_host() || src

/obj/item/device/radio/exosuit/tgui_status(mob/user, datum/tgui_state/state)
	if(!user?.client || (!on && !get_cell()))
		return STATUS_CLOSE
	var/mob/living/exosuit/E = loc
	if(!istype(E) || !E.head?.radio?.is_functional())
		return STATUS_CLOSE
	if((user in E.pilots) || (user == E))
		return user.shared_tgui_interaction(src)
	return STATUS_CLOSE

#undef RADIO_WIRE_SIGNAL
#undef RADIO_WIRE_RECEIVE
#undef RADIO_WIRE_TRANSMIT
