/**
 * tgui
 *
 * /tg/station user interface library
 */

/**
 * tgui datum (represents a UI).
 */
/datum/tgui
	/// The mob who opened/is using the UI.
	var/mob/user
	/// The object which owns the UI.
	var/datum/src_object
	/// The title of te UI.
	var/title
	/// The window_id for browse() and onclose().
	var/datum/tgui_window/window
	/// Key that is used for remembering the window geometry.
	var/window_key
	/// Deprecated: Window size.
	var/window_size
	/// The interface (template) to be used for this UI.
	var/interface
	/// Update the UI every MC tick.
	var/autoupdate = TRUE
	/// Digest of the dynamic payload last queued for this UI.
	var/last_update_hash
	/// An event arrived between open and the browser handshake.
	var/pending_full_update = FALSE
	/// If the UI has been initialized yet.
	var/initialized = FALSE
	/// Time of opening the window.
	var/opened_at
	/// Stops further updates when close() was called.
	var/closing = FALSE
	/// The status/visibility of the UI.
	var/status = STATUS_INTERACTIVE
	/// Timed refreshing state
	var/refreshing = FALSE
	/// Topic state used to determine status/interactability.
	var/datum/tgui_state/state = null
	/// The map z-level to display.
	var/map_z_level = 1
	/// The Parent UI
	var/datum/tgui/parent_ui
	/// Children of this UI
	var/list/children = list()

/**
 * public
 *
 * Create a new UI.
 *
 * required user mob The mob who opened/is using the UI.
 * required src_object datum The object or datum which owns the UI.
 * required interface string The interface used to render the UI.
 * optional title string The title of the UI.
 * optional parent_ui datum/tgui The parent of this UI.
 * optional ui_x int Deprecated: Window width.
 * optional ui_y int Deprecated: Window height.
 *
 * return datum/tgui The requested UI.
 */
/datum/tgui/New(mob/user, datum/src_object, interface, title, datum/tgui/parent_ui, ui_x, ui_y)
	src.user = user
	src.src_object = src_object
	src.window_key = "[TGUI_REF(src_object)]-main"
	src.interface = interface
	if(title)
		src.title = title
	src.state = src_object.tgui_state()
	src.parent_ui = parent_ui
	if(parent_ui)
		parent_ui.children += src

/**
 * public
 *
 * Open this UI (and initialize it with data).
 */
/datum/tgui/proc/open()
	if(!user?.client)
		close(can_be_suspended = FALSE)
		return FALSE
	if(window)
		return null
	process_status()
	if(status < STATUS_UPDATE)
		close(can_be_suspended = FALSE)
		return FALSE
	window = SStgui.request_pooled_window(user)
	if(!window)
		close(can_be_suspended = FALSE)
		return FALSE
	opened_at = world.time
	window.acquire_lock(src)
	if(!window.is_ready())
		window.initialize(
			strict_mode = TRUE,
			fancy = user.get_preference_value(/datum/client_preference/tgui_fancy) == GLOB.PREF_YES,
			assets = list(
				get_asset_datum(/datum/asset/simple/tgui),
			))
	else
		window.send_message("ping")
	if(closing || !user?.client || QDELETED(src_object) || QDELETED(window))
		close(can_be_suspended = FALSE)
		return FALSE
	send_assets()
	// Resource acknowledgements yield; access and ownership may change meanwhile.
	if(closing || !user?.client || QDELETED(src_object) || QDELETED(window))
		close(can_be_suspended = FALSE)
		return FALSE
	process_status()
	if(status < STATUS_UPDATE)
		close(can_be_suspended = FALSE)
		return FALSE
	send_payload(get_payload(with_data = TRUE), full = TRUE)
	SStgui.on_open(src)
	return TRUE

/datum/tgui/proc/send_assets()
	PRIVATE_PROC(TRUE)
	// [SIERRA-EDIT] - TGUI - Batch asset sending with one local browse_queue_flush and guard against close/disconnect.
	if(closing || !user?.client || QDELETED(src_object) || QDELETED(window))
		return
	var/list/assets = list(
		get_asset_datum(/datum/asset/simple/namespaced/fontawesome),
		get_asset_datum(/datum/asset/simple/namespaced/tgfont),
	)
	var/list/extra_assets = src_object.ui_assets(user)
	if(islist(extra_assets))
		assets += extra_assets

	var/flushqueue = window.send_assets(assets)

	if(flushqueue && !closing && user?.client && user.client.asset_delivery_mode != ASSET_DELIVERY_LOCAL)
		user.client.browse_queue_flush()
	// [/SIERRA-EDIT]

/**
 * public
 *
 * Close the UI, and all its children.
 */
/datum/tgui/proc/close(can_be_suspended = TRUE, logout = FALSE)
	if(closing)
		return
	closing = TRUE
	for(var/datum/tgui/child in children.Copy())
		child.close(can_be_suspended, logout)
	// If we don't have window_id, open proc did not have the opportunity
	// to finish, therefore it's safe to skip this whole block.
	if(window)
		// Windows you want to keep are usually blue screens of death
		// and we want to keep them around, to allow user to read
		// the error message properly.
		window.release_lock()
		window.close(can_be_suspended, logout)
		src_object?.tgui_close(user)
	SStgui.on_close(src)
	state = null
	if(parent_ui)
		parent_ui.children -= src
	parent_ui = null
	if(!QDELETED(src))
		qdel(src)

/**
 * public
 *
 * Enable/disable auto-updating of the UI.
 *
 * required autoupdate bool Enable/disable auto-updating.
 */
/datum/tgui/proc/set_autoupdate(autoupdate)
	src.autoupdate = autoupdate

/**
 * public
 *
 * Replace current ui.state with a new one.
 *
 * required state datum/ui_state/state Next state
 */
/datum/tgui/proc/set_state(datum/tgui_state/state)
	src.state = state

/**
 * public
 *
 * Makes an asset available to use in tgui.
 *
 * required asset datum/asset
 */
/datum/tgui/proc/send_asset(datum/asset/asset)
	if(!window)
		CRASH("send_asset() was called either without calling open() first or when open() did not return TRUE.")
	return window.send_asset(asset)

/**
 * public
 *
 * Send a full update to the client (includes static data).
 *
 * optional custom_data list Custom data to send instead of ui_data.
 * optional force bool Send an update even if UI is not interactive.
 */
/datum/tgui/proc/send_full_update(custom_data, force)
	if(!user?.client || closing)
		return
	if(!initialized)
		pending_full_update = TRUE
		return
	send_payload(get_payload(custom_data, force || status >= STATUS_UPDATE), full = TRUE)

/**
 * public
 *
 * Send a partial update to the client (excludes static data).
 *
 * optional custom_data list Custom data to send instead of ui_data.
 * optional force bool Send an update even if UI is not interactive.
 */
/datum/tgui/proc/send_update(custom_data, force)
	if(!user?.client || closing)
		return
	if(!initialized)
		if(!autoupdate || force || status < STATUS_UPDATE)
			pending_full_update = TRUE
		return
	send_payload(get_payload(custom_data, force || status >= STATUS_UPDATE), force)

/datum/tgui/proc/send_payload(list/payload, force = FALSE, full = FALSE)
	// Include config (especially status), data and shared state, never static assets.
	var/encoded = json_encode(payload)
	var/digest = md5(encoded)
	if(!full && !force && digest == last_update_hash)
		return
	if(full)
		var/static_data = src_object.tgui_static_data(user)
		if(static_data)
			payload["static_data"] = static_data
			encoded = json_encode(payload)
	if(closing || !window)
		return
	window.send_raw_message(TGUI_CREATE_MESSAGE_JSON("update", encoded))
	last_update_hash = digest

/**
 * private
 *
 * Package the data to send to the UI, as JSON.
 *
 * return list
 */
/datum/tgui/proc/get_payload(custom_data, with_data)
	var/list/json_data = list()
	json_data["config"] = list(
		"title" = title,
		"status" = status,
		"interface" = interface,
		"refreshing" = FALSE,
		"map" = (GLOB.using_map && GLOB.using_map.path) ? GLOB.using_map.path : "Unknown",
		"mapZLevel" = map_z_level,
		"ref" = "[TGUI_REF(src)]",
		"window" = list(
			"key" = window_key,
			"size" = window_size,
			"fancy" = user.get_preference_value(/datum/client_preference/tgui_fancy) == GLOB.PREF_YES,
			"locked" = user.get_preference_value(/datum/client_preference/tgui_lock) == GLOB.PREF_YES,
			"scale" = user.get_preference_value(/datum/client_preference/ui_scale) == GLOB.PREF_YES,
		),
		"client" = list(
			"ckey" = user.client.ckey,
			"address" = user.client.address,
			"computer_id" = user.client.computer_id,
		),
		"user" = list(
			"name" = "[user]",
			"observer" = isobserver(user),
		),
	)
	var/data = custom_data || with_data && src_object.tgui_data(user, src, state)
	if(data)
		json_data["data"] = data
	if(src_object.tgui_shared_states)
		json_data["shared"] = src_object.tgui_shared_states
	return json_data

/**
 * private
 *
 * Run an update cycle for this UI. Called internally by SStgui
 * every second or so.
 */
/datum/tgui/proc/process(force = FALSE)
	set waitfor = FALSE

	if(closing)
		return
	var/datum/host = src_object?.tgui_host(user)
	// If the object or user died (or something else), abort.
	if(QDELETED(src_object) || QDELETED(host) || QDELETED(user) || !user?.client || !window)
		close(can_be_suspended = FALSE)
		return
	// Validate ping
	if(!initialized && world.time - opened_at > TGUI_PING_TIMEOUT)
		log_tgui(user, \
			"Error: Zombie window detected, killing it with fire.\n" \
			+ "window_id: [window.id]\n" \
			+ "opened_at: [opened_at]\n" \
			+ "world.time: [world.time]")
		close(can_be_suspended = FALSE)
		return
	// Update through a normal call to ui_interact
	if(status != STATUS_DISABLED && (autoupdate || force))
		src_object.tgui_interact(user, src, parent_ui)
		return
	// Refresh event-driven windows when access changes.
	var/needs_update = process_status()
	if(status <= STATUS_CLOSE)
		close()
		return
	if(needs_update)
		send_update()

/**
 * private
 *
 * Updates the status, and returns TRUE if status has changed.
 */
/datum/tgui/proc/process_status()
	var/prev_status = status
	status = src_object.tgui_status(user, state)
	if(parent_ui)
		status = min(status, parent_ui.status)
	return prev_status != status

/datum/tgui/proc/set_map_z_level(nz)
	map_z_level = nz

/**
 * private
 *
 * Handle clicks from the UI.
 * Call the src_object's ui_act() if status is UI_INTERACTIVE.
 * If the src_object's ui_act() returns 1, update all UIs attacked to it.
 */
/datum/tgui/proc/on_message(type, list/payload, list/href_list)
	if(closing || QDELETED(src_object) || usr != user || !user?.client)
		return TRUE
	// Pass act type messages to tgui_act
	var/is_action = type && copytext(type, 1, 5) == "act/"
	if(is_action || type == "setSharedState")
		var/changed = process_status()
		if(status <= STATUS_CLOSE)
			close()
			return TRUE
		if(changed)
			send_update()
	if(is_action)
		var/act_type = copytext(type, 5)
		#ifdef TGUI_DEBUGGING
		log_tgui(user, "Action: [act_type] [href_list["payload"]], Window: [window.id], Source: [src_object]")
		#endif
		if(src_object.tgui_act(act_type, payload, src, state))
			SStgui.update_uis(src_object)
		return FALSE
	switch(type)
		if("ready", "ping/reply")
			var/refresh = pending_full_update || (initialized && type == "ready")
			initialized = TRUE
			pending_full_update = FALSE
			if(refresh)
				send_full_update()
		if("suspend")
			close(can_be_suspended = TRUE)
		if("close")
			close(can_be_suspended = FALSE)
		if("log")
			if(href_list["fatal"])
				close(can_be_suspended = FALSE)
		if("setSharedState")
			if(status != STATUS_INTERACTIVE)
				return
			var/key = href_list["key"]
			if(!istext(key) || !length(key))
				return
			var/value = href_list["value"]
			if(isnull(value))
				value = ""
			if(!istext(value) || length(value) > TGUI_PAYLOAD_CHUNK_SIZE * config.tgui_max_chunk_count || (length(value) && !rustg_json_is_valid(value)))
				return
			LAZYINITLIST(src_object.tgui_shared_states)
			src_object.tgui_shared_states[key] = value
			SStgui.update_uis(src_object)
		if("fallback")
			#ifdef TGUI_DEBUGGING
			log_tgui(user, "Fallback Triggered: [href_list["payload"]], Window: [window.id], Source: [src_object]")
			#endif
			src_object.tgui_fallback(payload)
