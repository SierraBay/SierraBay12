/obj/machinery/computer/air_control
	icon = 'icons/obj/machines/computer.dmi'
	icon_keyboard = "atmos_key"
	icon_screen = "tank"

	name = "atmospherics control console"
	machine_name = "atmosphere monitoring console"
	machine_desc = "Allows for the monitoring of the gases in an area by using a connected gas sensor, as well as controlling injection and output."

	var/frequency = 1441
	var/datum/radio_frequency/radio_connection

	var/pressure_setting = ONE_ATMOSPHERE * 45
	var/input_flow_setting = 200
	var/list/input_info = list()
	var/list/output_info = list()
	var/list/sensor_info = list()
	var/input_tag
	var/output_tag
	var/sensor_tag
	var/sensor_name
	var/refreshing_input = FALSE
	var/refreshing_output = FALSE
	var/refreshing_sensor = FALSE

	//switch output pressure mode from internal (0) to external (1)
	var/out_pressure_mode = 0

	var/automation = -1 //Disables section for anything not using automation. Currently only applies to fuel injection control subtype.

	var/list/data = list("screen" = 1)

/obj/machinery/computer/air_control/Initialize()
	. = ..()
	set_frequency(frequency)

/obj/machinery/computer/air_control/Destroy()
	if(radio_controller)
		radio_controller.remove_object(src, frequency)
	..()

/obj/machinery/computer/air_control/interface_interact(mob/user)
	ui_interact(user)
	return TRUE

/obj/machinery/computer/air_control/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/computer/air_control/proc/get_console_data()
	if(sensor_info)
		var/list/temp = list()
		if(input_tag || output_tag)
			data["control"] = 1
		else
			data["control"] = 0

		if(!sensor_name && sensor_tag)
			temp += list("long_name" = sensor_tag)
		else
			temp += list("long_name" = sensor_name)
		if(sensor_info["pressure"])
			temp += list("pressure" = sensor_info["pressure"])
		if(sensor_info["temperature"])
			temp += list("temperature" = sensor_info["temperature"])

		data["gasses"] = list()

		if(sensor_info["gas"])
			data["gasses"] = sensor_info["gas"]

		data["sensors"] = list(temp)
		refreshing_sensor = FALSE
	else if(!refreshing_sensor)
		data["sensors"] = list()

	if(frequency%10)
		data["frequency"] = frequency/10
	else
		data["frequency"] = "[frequency/10].0"
	data["input_tag"] = input_tag
	data["output_tag"] = output_tag
	data["sensor_tag"] = sensor_tag

	if(input_info)
		data["input_present"] = TRUE
		data["in_power"] = input_info["power"]
		data["atmos_volume"] =  ATMOS_DEFAULT_VOLUME_PUMP+500
		data["input_flow_setting"] = round(input_flow_setting, 0.1)
		refreshing_input = FALSE
	else if(!refreshing_input)
		data["input_present"] = FALSE

	if(output_info)
		data["output_present"] = TRUE
		data["out_power"] = output_info["power"]
		data["max_pump_pressure"] = MAX_PUMP_PRESSURE
		data["out_pressure_setting"] = pressure_setting
		data["external_pressure"] = output_info["external"]
		refreshing_output = FALSE
	else if(!refreshing_output)
		data["output_present"] = FALSE

	data["out_pressure_mode"] = out_pressure_mode

	data["automation"] = automation

/obj/machinery/computer/air_control/Process()
	..()

/obj/machinery/computer/air_control/receive_signal(datum/signal/signal)
	if(!signal || signal.encryption)
		return

	var/id_tag = signal.data["tag"]
	if(sensor_tag == id_tag)
		sensor_info = signal.data
	else if(input_tag == id_tag)
		input_info = signal.data
	else if(output_tag == id_tag)
		output_info = signal.data
	else
		..(signal)

/obj/machinery/computer/air_control/proc/set_frequency(new_frequency)
	radio_controller.remove_object(src, frequency)
	frequency = new_frequency
	radio_connection = radio_controller.add_object(src, frequency, RADIO_ATMOSIA)

// [SIERRA-ADD]
/obj/machinery/computer/air_control/proc/invalidate_radio_tags()
	radio_connection?.invalidate_receiver_index(RADIO_ATMOSIA)

/obj/machinery/computer/air_control/set_variable_value(varname, value)
	. = ..()
	if(varname == "input_tag" || varname == "output_tag" || varname == "sensor_tag")
		invalidate_radio_tags()
// [/SIERRA-ADD]

/obj/machinery/computer/air_control/OnTopic(mob/user, href_list, datum/topic_state/state)
	if(..())
		return TOPIC_HANDLED

	var/datum/signal/signal = new
	signal.transmission_method = 1 //radio signal
	signal.source = src

	if(href_list["in_refresh_status"])
		input_info = null
		refreshing_input = TRUE
		signal.data = list ("tag" = input_tag, "status" = 1)
		. = 1

	if(href_list["in_toggle_injector"])
		input_info = null
		refreshing_input = TRUE
		signal.data = list ("tag" = input_tag, "power_toggle" = 1)
		. = 1

	if(href_list["in_set_flowrate"])
		input_info = null
		refreshing_input = TRUE
		input_flow_setting = input("What would you like to set the rate limit to?", "Set Volume", input_flow_setting) as num|null
		input_flow_setting = clamp(input_flow_setting, 0, ATMOS_DEFAULT_VOLUME_PUMP+500)
		signal.data = list ("tag" = input_tag, "set_volume_rate" = "[input_flow_setting]")
		. = 1

	if(href_list["in_set_max"])
		input_info = null
		refreshing_input = TRUE
		input_flow_setting = ATMOS_DEFAULT_VOLUME_PUMP+500
		signal.data = list ("tag" = input_tag, "set_volume_rate" = "[input_flow_setting]")
		. = 1

	if(href_list["out_refresh_status"])
		output_info = null
		refreshing_output = TRUE
		signal.data = list ("tag" = output_tag, "status" = 1)
		. = 1

	if(href_list["out_toggle_power"])
		output_info = null
		refreshing_output = TRUE
		signal.data = list ("tag" = output_tag, "power_toggle" = 1, "status" = 1)
		. = 1

	if(href_list["out_set_pressure"])
		output_info = null
		refreshing_output = TRUE
		pressure_setting = input("How much pressure would you like to output?", "Set Pressure", pressure_setting) as num|null
		pressure_setting = clamp(pressure_setting, 0, MAX_PUMP_PRESSURE)
		signal.data = list ("tag" = output_tag, "set_internal_pressure" = pressure_setting, "status" = 1)
		. = 1

	if(href_list["s_out_set_pressure"])
		output_info = null
		refreshing_output = TRUE
		pressure_setting = input("How much pressure would you like to maintain inside the core?", "Set Core Pressure", pressure_setting) as num|null
		pressure_setting = clamp(pressure_setting, 0, MAX_PUMP_PRESSURE)
		signal.data = list ("tag" = output_tag, "set_external_pressure" = pressure_setting, "checks" = 1, "status" = 1)
		. = 1

	if(href_list["s_set_default"])
		output_info = null
		refreshing_output = TRUE
		signal.data = list("tag" = output_tag, "set_external_pressure" = pressure_setting, "checks" = 1, "status" = 1)
		. = 1

	if(href_list["out_set_max"])
		output_info = null
		refreshing_output = TRUE
		pressure_setting = MAX_PUMP_PRESSURE
		signal.data = list ("tag" = output_tag, "set_internal_pressure" = pressure_setting, "status" = 1)
		. = 1

	if(href_list["set_frequency"])
		var/F = input("What frequency would you like to set this to? (Decimal is added automatically)", "Adjust Frequency", frequency) as num|null
		if(F)
			frequency = F
			set_frequency(F)
		return TOPIC_REFRESH

	if(href_list["set_input_tag"])
		var/t = sanitizeSafe(input(usr, "Enter the input ID tag.", src.name, src.input_tag), MAX_NAME_LEN)
		t = sanitizeSafe(t, MAX_NAME_LEN)
		if (t)
			src.input_tag = t
			invalidate_radio_tags() // [SIERRA-ADD]
		return TOPIC_REFRESH

	if(href_list["set_output_tag"])
		var/t = sanitizeSafe(input(usr, "Enter the output ID tag.", src.name, src.output_tag), MAX_NAME_LEN)
		t = sanitizeSafe(t, MAX_NAME_LEN)
		if (t)
			src.output_tag = t
			invalidate_radio_tags() // [SIERRA-ADD]
		return TOPIC_REFRESH

	if(href_list["set_sensor_tag"])
		var/t = sanitizeSafe(input(usr, "Enter the sensor ID tag.", src.name, src.sensor_tag))
		t = sanitizeSafe(t, MAX_NAME_LEN)
		if(t)
			src.sensor_tag = t
			invalidate_radio_tags() // [SIERRA-ADD]
		return TOPIC_REFRESH

	if(href_list["set_sensor_name"])
		var/t = sanitizeSafe(input(usr, "Enter the sensor name.", src.name, src.sensor_name))
		t = sanitizeSafe(t, MAX_NAME_LEN)
		if(t)
			src.sensor_name = t
		return TOPIC_REFRESH

	if(href_list["toggle_pressure_mode"])
		out_pressure_mode = !out_pressure_mode
		return TOPIC_REFRESH

	if(href_list["set_screen"])
		data["screen"] = text2num(href_list["set_screen"])
		return TOPIC_REFRESH

	if(!radio_connection)
		return TOPIC_HANDLED

	signal.data["sigtype"] = "command"
	signal.data["status"] = TRUE
	radio_connection.post_signal(src, signal, radio_filter = RADIO_ATMOSIA)

/obj/machinery/computer/air_control/fuel_injection
	icon = 'icons/obj/machines/computer.dmi'
	icon_screen = "alert:0"
	machine_name = "injector control"
	machine_desc = "An atmosphere monitoring console, modified specifically for controlling gas injectors."

	var/device_tag
	var/list/device_info = list()

	automation = 0

	var/cutoff_temperature = 2000
	var/on_temperature = 1200

/obj/machinery/computer/air_control/fuel_injection/receive_signal(datum/signal/signal)
	if(!signal || signal.encryption) return

	var/id_tag = signal.data["tag"]

	if(device_tag == id_tag)
		device_info = signal.data
	else
		..(signal)

// [SIERRA-ADD]
/obj/machinery/computer/air_control/fuel_injection/set_variable_value(varname, value)
	. = ..()
	if(varname == "device_tag")
		invalidate_radio_tags()
// [/SIERRA-ADD]

/obj/machinery/computer/air_control/fuel_injection/Topic(href, href_list)
	if((. = ..()))
		return

	if(href_list["toggle_automation"])
		automation = !automation

		var/datum/signal/signal = new
		signal.transmission_method = 1 //radio signal
		signal.source = src
		signal.data = list(
			"tag" = device_tag,
			"power_toggle" = 1,
			"sigtype" = "command"
		)
		..()

/obj/machinery/computer/air_control/fuel_injection/Process()
	if(automation)
		if(!radio_connection)
			return 0

		var/injecting = 0
		if(sensor_info)
			if(sensor_info["temperature"])
				if(sensor_info["temperature"] >= cutoff_temperature)
					injecting = 0
				else if(sensor_info["temperature"] <= on_temperature)
					injecting = 1

		var/datum/signal/signal = new
		signal.transmission_method = 1 //radio signal
		signal.source = src

		signal.data = list(
			"tag" = device_tag,
			"set_power" = injecting,
			"sigtype" = "command"
		)

		radio_connection.post_signal(src, signal, radio_filter = RADIO_ATMOSIA)

	..()

/obj/machinery/computer/air_control/supermatter_core
	icon = 'icons/obj/machines/computer.dmi'
	frequency = 1438
	out_pressure_mode = 1
	machine_name = "core control"
	machine_desc = "An atmosphere monitoring console, modified for use in a supermatter engine."

/obj/machinery/computer/air_control/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/computer/air_control/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "AirControlConsole", name)
		ui.open()

/obj/machinery/computer/air_control/proc/tgui_plain_gas_symbol(raw_symbol)
	if(!istext(raw_symbol) || !length(raw_symbol))
		return "X"
	var/static/list/symbol_lookup
	if(!symbol_lookup && gas_data)
		symbol_lookup = list()
		for(var/gas_id in gas_data.gases)
			var/html_sym = gas_data.symbol_html[gas_id]
			if(istext(html_sym))
				symbol_lookup[html_sym] = gas_data.symbol[gas_id]
	if(symbol_lookup && symbol_lookup[raw_symbol])
		return symbol_lookup[raw_symbol]
	var/plain = trimtext(html_decode(strip_html_properly(raw_symbol)))
	return length(plain) ? plain : "X"

/obj/machinery/computer/air_control/proc/tgui_build_gas_list()
	var/list/result = list()
	var/list/raw_gases = sensor_info?["gas"]
	if(!islist(raw_gases))
		return result
	for(var/list/entry as anything in raw_gases)
		if(!islist(entry))
			continue
		var/pct = isnum(entry["percent"]) ? entry["percent"] : text2num(entry["percent"])
		result += list(list(
			"symbol" = tgui_plain_gas_symbol(entry["symbol"]),
			"percent" = isnum(pct) ? round(pct, 0.01) : 0,
		))
	return result

/obj/machinery/computer/air_control/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/has_sensor = !!length(sensor_info)
	if(has_sensor)
		refreshing_sensor = FALSE
	var/has_input = !!length(input_info)
	if(has_input)
		refreshing_input = FALSE
	var/has_output = !!length(output_info)
	if(has_output)
		refreshing_output = FALSE

	var/raw_pressure = has_sensor ? text2num("[sensor_info["pressure"]]") : null
	var/raw_temp = has_sensor ? text2num("[sensor_info["temperature"]]") : null
	var/raw_in_flow = has_input ? text2num("[input_info["volume_rate"]]") : null
	var/raw_ext_pressure = has_output ? text2num("[output_info["external"]]") : null

	var/freq_int = isnum(frequency) ? round(frequency) : 0
	var/freq_display = (freq_int % 10) ? "[freq_int / 10]" : "[freq_int / 10].0"

	return list(
		"sensor_present" = has_sensor,
		"sensor_name" = sensor_name ? html_decode(sensor_name) : (sensor_tag ? html_decode(sensor_tag) : ""),
		"sensor_tag" = sensor_tag ? html_decode(sensor_tag) : "",
		"sensor_pressure" = isnum(raw_pressure) ? round(raw_pressure, 0.1) : null,
		"sensor_temperature" = isnum(raw_temp) ? round(raw_temp, 0.1) : null,
		"refreshing_sensor" = !!refreshing_sensor,
		"gasses" = has_sensor ? tgui_build_gas_list() : list(),
		"has_control" = !!(input_tag || output_tag),
		"automation" = automation,
		"is_fuel_injection" = FALSE,
		"input_tag" = input_tag ? html_decode(input_tag) : "",
		"input_present" = has_input,
		"in_power" = has_input ? !!input_info["power"] : FALSE,
		"atmos_volume" = ATMOS_DEFAULT_VOLUME_PUMP + 500,
		"input_flow_setting" = round(input_flow_setting, 0.1),
		"input_flow_rate" = isnum(raw_in_flow) ? round(raw_in_flow, 0.1) : null,
		"refreshing_input" = !!refreshing_input,
		"output_tag" = output_tag ? html_decode(output_tag) : "",
		"output_present" = has_output,
		"out_power" = has_output ? !!output_info["power"] : FALSE,
		"out_pressure_mode" = !!out_pressure_mode,
		"max_pump_pressure" = MAX_PUMP_PRESSURE,
		"out_pressure_setting" = round(pressure_setting, 0.1),
		"default_pressure_setting" = round(initial(pressure_setting), 0.1),
		"external_pressure" = isnum(raw_ext_pressure) ? round(raw_ext_pressure, 0.1) : null,
		"refreshing_output" = !!refreshing_output,
		"frequency" = freq_int,
		"frequency_display" = freq_display,
	)

/obj/machinery/computer/air_control/proc/tgui_post_atmos_signal(list/payload)
	if(!radio_connection || !islist(payload))
		return FALSE
	var/datum/signal/signal = new
	signal.transmission_method = 1
	signal.source = src
	payload["sigtype"] = "command"
	if(isnull(payload["status"]))
		payload["status"] = TRUE
	signal.data = payload
	radio_connection.post_signal(src, signal, radio_filter = RADIO_ATMOSIA)
	return TRUE

/obj/machinery/computer/air_control/proc/tgui_sanitize_tag(raw)
	if(!istext(raw))
		return null
	var/clean = sanitizeSafe(raw, MAX_NAME_LEN, encode = 0)
	return length(clean) ? clean : null

/obj/machinery/computer/air_control/proc/tgui_handle_input_act(action, list/params)
	var/max_flow = ATMOS_DEFAULT_VOLUME_PUMP + 500
	switch(action)
		if("in_refresh_status")
			input_info = null
			refreshing_input = TRUE
			tgui_post_atmos_signal(list("tag" = input_tag, "status" = 1))
			return TRUE
		if("in_toggle_injector")
			if(!input_tag)
				return FALSE
			input_info = null
			refreshing_input = TRUE
			tgui_post_atmos_signal(list("tag" = input_tag, "power_toggle" = 1))
			return TRUE
		if("in_set_flowrate")
			var/raw = istext(params["value"]) ? text2num(params["value"]) : params["value"]
			if(!input_tag || !isnum(raw))
				return FALSE
			input_flow_setting = clamp(round(raw, 0.1), 0, max_flow)
			input_info = null
			refreshing_input = TRUE
			tgui_post_atmos_signal(list("tag" = input_tag, "set_volume_rate" = "[input_flow_setting]"))
			return TRUE
		if("in_set_max")
			if(!input_tag)
				return FALSE
			input_flow_setting = max_flow
			input_info = null
			refreshing_input = TRUE
			tgui_post_atmos_signal(list("tag" = input_tag, "set_volume_rate" = "[input_flow_setting]"))
			return TRUE
	return null

/obj/machinery/computer/air_control/proc/tgui_handle_output_act(action, list/params)
	switch(action)
		if("out_refresh_status")
			output_info = null
			refreshing_output = TRUE
			tgui_post_atmos_signal(list("tag" = output_tag, "status" = 1))
			return TRUE
		if("out_toggle_power")
			if(!output_tag)
				return FALSE
			output_info = null
			refreshing_output = TRUE
			tgui_post_atmos_signal(list("tag" = output_tag, "power_toggle" = 1, "status" = 1))
			return TRUE
		if("out_set_pressure")
			var/raw = istext(params["value"]) ? text2num(params["value"]) : params["value"]
			if(!output_tag || !isnum(raw))
				return FALSE
			pressure_setting = clamp(round(raw, 0.1), 0, MAX_PUMP_PRESSURE)
			output_info = null
			refreshing_output = TRUE
			tgui_post_atmos_signal(list("tag" = output_tag, "set_internal_pressure" = pressure_setting, "status" = 1))
			return TRUE
		if("s_out_set_pressure")
			var/raw = istext(params["value"]) ? text2num(params["value"]) : params["value"]
			if(!output_tag || !isnum(raw))
				return FALSE
			pressure_setting = clamp(round(raw, 0.1), 0, MAX_PUMP_PRESSURE)
			output_info = null
			refreshing_output = TRUE
			tgui_post_atmos_signal(list("tag" = output_tag, "set_external_pressure" = pressure_setting, "checks" = 1, "status" = 1))
			return TRUE
		if("s_set_default")
			if(!output_tag)
				return FALSE
			pressure_setting = initial(pressure_setting)
			output_info = null
			refreshing_output = TRUE
			tgui_post_atmos_signal(list("tag" = output_tag, "set_external_pressure" = pressure_setting, "checks" = 1, "status" = 1))
			return TRUE
		if("out_set_max")
			if(!output_tag)
				return FALSE
			pressure_setting = MAX_PUMP_PRESSURE
			output_info = null
			refreshing_output = TRUE
			tgui_post_atmos_signal(list("tag" = output_tag, "set_internal_pressure" = pressure_setting, "status" = 1))
			return TRUE
	return null

/obj/machinery/computer/air_control/proc/tgui_handle_config_act(action, list/params)
	switch(action)
		if("set_frequency")
			var/raw = istext(params["value"]) ? text2num(params["value"]) : params["value"]
			if(!isnum(raw))
				return FALSE
			set_frequency(clamp(round(raw), 1200, 1600))
			return TRUE
		if("set_input_tag")
			var/clean = tgui_sanitize_tag(params["value"])
			if(!clean)
				return FALSE
			input_tag = clean
			input_info = null
			invalidate_radio_tags()
			return TRUE
		if("set_output_tag")
			var/clean = tgui_sanitize_tag(params["value"])
			if(!clean)
				return FALSE
			output_tag = clean
			output_info = null
			invalidate_radio_tags()
			return TRUE
		if("set_sensor_tag")
			var/clean = tgui_sanitize_tag(params["value"])
			if(!clean)
				return FALSE
			sensor_tag = clean
			sensor_info = null
			invalidate_radio_tags()
			return TRUE
		if("set_sensor_name")
			var/clean = tgui_sanitize_tag(params["value"])
			if(!clean)
				return FALSE
			sensor_name = clean
			return TRUE
		if("toggle_pressure_mode")
			out_pressure_mode = !out_pressure_mode
			return TRUE
	return null

/obj/machinery/computer/air_control/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/handled = tgui_handle_input_act(action, params)
	if(!isnull(handled))
		if(handled)
			add_fingerprint(ui.user)
		return handled
	handled = tgui_handle_output_act(action, params)
	if(!isnull(handled))
		if(handled)
			add_fingerprint(ui.user)
		return handled
	handled = tgui_handle_config_act(action, params)
	if(!isnull(handled))
		if(handled)
			add_fingerprint(ui.user)
		return handled
	return FALSE

/obj/machinery/computer/air_control/fuel_injection/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = ..()
	data["is_fuel_injection"] = TRUE
	data["device_tag"] = device_tag ? html_decode(device_tag) : ""
	data["device_present"] = !!length(device_info)
	data["device_power"] = length(device_info) ? !!device_info["power"] : FALSE
	data["cutoff_temperature"] = cutoff_temperature
	data["on_temperature"] = on_temperature
	return data

/obj/machinery/computer/air_control/fuel_injection/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(action != "toggle_automation" && action != "set_device_tag")
		return ..()
	if(!ui || ui.closing || ui.user != usr || ui.status != STATUS_INTERACTIVE || !usr?.client)
		return TRUE
	if(action == "toggle_automation")
		automation = !automation
		if(device_tag)
			tgui_post_atmos_signal(list("tag" = device_tag, "power_toggle" = 1))
		CouldUseTopic(ui.user)
		add_fingerprint(ui.user)
		return TRUE
	var/clean = tgui_sanitize_tag(params["value"])
	if(!clean)
		return FALSE
	device_tag = clean
	device_info = null
	invalidate_radio_tags()
	CouldUseTopic(ui.user)
	add_fingerprint(ui.user)
	return TRUE
