#define INTERCOM_WIRE_SIGNAL 1
#define INTERCOM_WIRE_RECEIVE 2
#define INTERCOM_WIRE_TRANSMIT 4

/obj/item/device/radio/intercom/interact(mob/user)
	if(!user)
		return FALSE

	if(b_stat)
		wires.Interact(user)
	else
		tgui_interact(user)
	return TRUE

/obj/item/device/radio/intercom/tgui_status(mob/user, datum/tgui_state/state)
	if(!user?.client)
		return STATUS_CLOSE
	if(buildstage != 2 || !on)
		return STATUS_CLOSE
	return min(..(), CanUseTopic(user))

/obj/item/device/radio/intercom/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "Intercom", name)
		ui.open()

/obj/item/device/radio/intercom/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	data["mic_status"] = !!broadcasting
	data["speaker"] = !!listening
	data["mic_cut"] = !!(wires.IsIndexCut(INTERCOM_WIRE_TRANSMIT) || wires.IsIndexCut(INTERCOM_WIRE_SIGNAL))
	data["spk_cut"] = !!(wires.IsIndexCut(INTERCOM_WIRE_RECEIVE) || wires.IsIndexCut(INTERCOM_WIRE_SIGNAL))
	data["freq"] = format_frequency(frequency)
	data["default_freq"] = default_frequency ? format_frequency(default_frequency) : null
	data["rawfreq"] = num2text(frequency)
	data["min_freq"] = PUBLIC_LOW_FREQ
	data["max_freq"] = PUBLIC_HIGH_FREQ
	data["use_synd_mode"] = !!syndie

	var/list/chanlist = list_channels(user)
	data["channels"] = (islist(chanlist) && length(chanlist)) ? chanlist : list()
	return data

/obj/item/device/radio/intercom/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("talk")
			ToggleBroadcast()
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
			return TRUE
		if("freq")
			var/new_frequency = frequency
			if(!isnull(params["target"]))
				var/target = text2num(params["target"])
				if(isnull(target))
					return FALSE
				new_frequency = target
			else
				var/delta = text2num(params["delta"])
				if(isnull(delta))
					return FALSE
				new_frequency = frequency + delta
			if(new_frequency < PUBLIC_LOW_FREQ || new_frequency > PUBLIC_HIGH_FREQ)
				new_frequency = sanitize_frequency(new_frequency)
			set_frequency(new_frequency)
			return TRUE
		if("default_freq")
			reset_frequency()
			return TRUE
		if("spec_freq")
			var/freq = params["freq"]
			if(has_channel_access(usr, freq))
				set_frequency(text2num(freq))
			return TRUE

#undef INTERCOM_WIRE_SIGNAL
#undef INTERCOM_WIRE_RECEIVE
#undef INTERCOM_WIRE_TRANSMIT
