// [SIERRA-EDIT] - Migrate Echo Editor from NanoUI to TGUI 6
/datum/nano_module/echo_editor
	name = "Echo Editor"
	available_to_ai = 0
	var/datum/sound_player/player
	var/atom/source

/datum/nano_module/echo_editor/New(datum/sound_player/player)
	src.host = player.actual_instrument
	src.player = player

/datum/nano_module/echo_editor/Destroy()
	player = null
	source = null
	return ..()

/datum/nano_module/echo_editor/tgui_host(mob/user)
	return host ? host : src

/datum/nano_module/echo_editor/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/datum/nano_module/echo_editor/ui_interact(mob/user, ui_key = "echo_editor", datum/nanoui/ui = null, force_open = 0)
	tgui_interact(user)

/datum/nano_module/echo_editor/tgui_interact(mob/user, datum/tgui/ui = null, datum/tgui/parent_ui = null, custom_state = null)
	if(!player)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "EchoEditor", name, parent_ui)
		ui.open()

/datum/nano_module/echo_editor/tgui_static_data(mob/user)
	var/list/params_list = list()
	for(var/i in 1 to 18)
		var/list/bounds = GLOB.musical_config.echo_params_bounds[i]
		params_list += list(list(
			"index" = i,
			"name" = GLOB.musical_config.echo_param_names[i],
			"desc" = GLOB.musical_config.echo_param_desc[i],
			"min" = bounds[1],
			"max" = bounds[2],
			"default" = GLOB.musical_config.echo_default[i],
			"real" = bounds[3] ? TRUE : FALSE,
		))
	return list("params" = params_list)

/datum/nano_module/echo_editor/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/values = list()
	if(player && islist(player.echo))
		for(var/i in 1 to 18)
			values += player.echo[i]
	return list("values" = values)

/datum/nano_module/echo_editor/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(!player || !islist(player.echo))
		return FALSE

	switch(action)
		if("reset_all")
			player.echo = GLOB.musical_config.echo_default.Copy()
			return TRUE
		if("set", "reset", "desc")
			var/index = text2num(params["index"])
			if(!isnum(index) || isnan(index) || isinf(index))
				return FALSE
			index = round(index)
			if(!(index in 1 to 18))
				return FALSE
			var/param_name = GLOB.musical_config.echo_param_names[index]
			var/param_desc = GLOB.musical_config.echo_param_desc[index]
			var/default_val = GLOB.musical_config.echo_default[index]
			var/list/bounds = GLOB.musical_config.echo_params_bounds[index]
			var/bound_min = bounds[1]
			var/bound_max = bounds[2]
			var/reals_allowed = bounds[3]
			switch(action)
				if("set")
					var/new_value
					if(!isnull(params["value"]))
						new_value = text2num(params["value"])
					else
						new_value = tgui_input_number(ui.user, "[param_name]: [bound_min] - [bound_max]", param_name, player.echo[index], bound_max, bound_min, round_value = !reals_allowed)
					if(!isnum(new_value) || isnan(new_value) || isinf(new_value) || QDELETED(src) || !player || tgui_status(ui.user, state) != STATUS_INTERACTIVE)
						return FALSE
					new_value = clamp(new_value, bound_min, bound_max)
					player.echo[index] = reals_allowed ? round(new_value, 0.001) : round(new_value)
					return TRUE
				if("reset")
					player.echo[index] = default_val
					return TRUE
				if("desc")
					to_chat(ui.user, "[param_name]: from [bound_min] to [bound_max] (default: [default_val])<br>[param_desc]")
					return FALSE
	return FALSE
// [/SIERRA-EDIT]
