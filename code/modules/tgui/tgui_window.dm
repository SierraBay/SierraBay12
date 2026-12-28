/**
 * Copyright (c) 2020 Aleksej Komarov
 * SPDX-License-Identifier: MIT
 */

/datum/tgui_window
	var/id
	var/client/client
	var/pooled
	var/pool_index
	var/is_browser = FALSE
	var/status = TGUI_WINDOW_CLOSED
	var/locked = FALSE
	var/datum/tgui/locked_by
	var/datum/subscriber_object
	var/subscriber_delegate
	var/fatally_errored = FALSE
	var/message_queue
	// [SIERRA-EDIT] - TGUI - Statically type sent_assets for Copy().
	var/list/sent_assets = list()
	// [/SIERRA-EDIT]
	/// Incoming chunks are scoped to the UI that owns this window lock.
	var/list/oversized_payloads = list()
	// Vars passed to initialize proc (and saved for later)
	var/initial_strict_mode
	var/initial_fancy
	var/initial_assets
	var/initial_inline_html
	var/initial_inline_js
	var/initial_inline_css

/**
 * public
 *
 * Create a new tgui window.
 *
 * required client /client
 * required id string A unique window identifier.
 */
/datum/tgui_window/New(client/client, id, pooled = FALSE)
	src.id = id
	src.client = client
	src.client.tgui_windows[id] = src
	src.pooled = pooled
	if(pooled)
		src.pool_index = TGUI_WINDOW_INDEX(id)


/**
 * public
 *
 * Initializes the window with a fresh page. Puts window into the "loading"
 * state. You can begin sending messages right after initializing. Messages
 * will be put into the queue until the window finishes loading.
 *
 * optional strict_mode bool - Enables strict error handling and BSOD.
 * optional fancy bool - If TRUE and if this is NOT a panel, will hide the window titlebar.
 * optional assets list - List of assets to load during initialization.
 * optional inline_html string - Custom HTML to inject.
 * optional inline_js string - Custom JS to inject.
 * optional inline_css string - Custom CSS to inject.
 */
/datum/tgui_window/proc/initialize(
		strict_mode = FALSE,
		fancy = FALSE,
		assets = list(),
		inline_html = "",
		inline_js = "",
		inline_css = "")
	#ifdef TGUI_DEBUGGING
	log_tgui(client, "[id]/initiailize ([src])")
	#endif
	if(!client)
		return
	clear_oversized_payloads()
	src.initial_strict_mode = strict_mode
	src.initial_fancy = fancy
	src.initial_assets = assets
	src.initial_inline_html = inline_html
	src.initial_inline_js = inline_js
	src.initial_inline_css = inline_css
	status = TGUI_WINDOW_LOADING
	fatally_errored = FALSE
	// Build window options
	// Keep WebView2's exposed surface dark while the page repaints during resize.
	var/options = "file=[id].html;can_minimize=0;auto_format=0;inner-background-color=#252525;"
	// Remove titlebar and resize handles for a fancy window
	if(fancy)
		options += "titlebar=0;can_resize=0;"
	else
		options += "titlebar=1;can_resize=1;"
	// Generate page html
	var/html = SStgui.basehtml
	html = replacetextEx(html, "\[tgui:windowId]", id)
	html = replacetextEx(html, "\[tgui:strictMode]", strict_mode)
	// Inject assets
	// [SIERRA-EDIT] - TGUI - Resolve asset URLs per client and flush local browse_rsc queue before loading page.
	var/inline_assets_str = ""
	var/flush_queue = FALSE
	for(var/datum/asset/asset in assets)
		var/mappings = asset.get_url_mappings(client)
		for(var/name in mappings)
			var/url = mappings[name]
			// Not encoding since asset strings are considered safe
			if(copytext(name, -4) == ".css")
				inline_assets_str += "Byond.loadCss('[url]', true);\n"
			else if(copytext(name, -3) == ".js")
				inline_assets_str += "Byond.loadJs('[url]', true);\n"
		if(asset.send(client))
			flush_queue = TRUE
	if(flush_queue && client.asset_delivery_mode == ASSET_DELIVERY_LOCAL)
		client.browse_queue_flush()
		if(!client || status == TGUI_WINDOW_CLOSED)
			return
	// [/SIERRA-EDIT]
	if(length(inline_assets_str))
		inline_assets_str = "<script>\n" + inline_assets_str + "</script>\n"
	html = replacetextEx(html, "<!-- tgui:assets -->\n", inline_assets_str)
	// Inject inline HTML
	if(inline_html)
		html = replacetextEx(html, "<!-- tgui:inline-html -->", inline_html)
	// Inject inline JS
	if(inline_js)
		inline_js = "<script>\n[inline_js]\n</script>"
		html = replacetextEx(html, "<!-- tgui:inline-js -->", inline_js)
	// Inject inline CSS
	if(inline_css)
		inline_css = "<style>\n[inline_css]\n</style>"
		html = replacetextEx(html, "<!-- tgui:inline-css -->", inline_css)
	// Open the window
	show_browser(client, html, "window=[id];[options]")
	// Detect whether the control is a browser
	is_browser = winexists(client, id) == "BROWSER"
	// Instruct the client to signal UI when the window is closed.
	if(!is_browser)
		winset(client, id, "on-close=\"uiclose [id]\"")

/**
 * public
 *
 * Reinitializes the panel with previous data used for initialization.
 */
// [SIERRA-EDIT] - TGUI - Split saved initialize() and batch resend of sent_assets with close/disconnect guards.
/datum/tgui_window/proc/initialize_saved()
	initialize(
		strict_mode = initial_strict_mode,
		fancy = initial_fancy,
		assets = initial_assets,
		inline_html = initial_inline_html,
		inline_js = initial_inline_js,
		inline_css = initial_inline_css)

/datum/tgui_window/proc/reinitialize()
	initialize_saved()
	// Resend assets
	if(!client || status == TGUI_WINDOW_CLOSED || !length(sent_assets))
		return
	send_assets(sent_assets.Copy())
// [/SIERRA-EDIT]

/// Idle pooled windows must not be opened or locked by manual recovery.
/datum/tgui_window/proc/refresh_ui()
	if(!locked || QDELETED(locked_by) || locked_by.closing)
		return FALSE
	reinitialize()
	return TRUE

// [SIERRA-ADD] - TGUI - Reset loading state and queue a full update before reinitializing for a delivery mode change.
/datum/tgui_window/proc/prepare_fallback_reinit(allow_fatally_errored = FALSE)
	if(!locked || QDELETED(locked_by) || locked_by.closing || (!allow_fatally_errored && fatally_errored))
		return FALSE
	locked_by.pending_full_update = TRUE
	locked_by.opened_at = world.time
	message_queue = null
	return TRUE

/datum/tgui_window/proc/reinitialize_for_fallback()
	if(!prepare_fallback_reinit())
		return FALSE
	reinitialize()
	return TRUE
// [/SIERRA-ADD]

/**
 * public
 *
 * Checks if the window is ready to receive data.
 *
 * return bool
 */
/datum/tgui_window/proc/is_ready()
	return status == TGUI_WINDOW_READY

/**
 * public
 *
 * Checks if the window can be sanely suspended.
 *
 * return bool
 */
/datum/tgui_window/proc/can_be_suspended()
	return !fatally_errored \
		&& pooled \
		&& pool_index > 0 \
		&& pool_index <= TGUI_WINDOW_SOFT_LIMIT \
		&& status == TGUI_WINDOW_READY

/**
 * public
 *
 * Acquire the window lock. Pool will not be able to provide this window
 * to other UIs for the duration of the lock.
 *
 * Can be given an optional tgui datum, which will hook its on_message
 * callback into the message stream.
 *
 * optional ui /datum/tgui
 */
/datum/tgui_window/proc/acquire_lock(datum/tgui/ui)
	locked = TRUE
	locked_by = ui

/**
 * Release the window lock.
 */
/datum/tgui_window/proc/release_lock()
	clear_oversized_payloads()
	// Clean up assets sent by tgui datum which requested the lock
	if(locked)
		sent_assets = list()
	locked = FALSE
	locked_by = null

/**
 * public
 *
 * Subscribes the datum to consume window messages on a specified proc.
 *
 * Note, that this supports only one subscriber, because code for that
 * is simpler and therefore faster. If necessary, this can be rewritten
 * to support multiple subscribers.
 */
/datum/tgui_window/proc/subscribe(datum/object, delegate)
	subscriber_object = object
	subscriber_delegate = delegate

/**
 * public
 *
 * Unsubscribes the datum. Do not forget to call this when cleaning up.
 */
/datum/tgui_window/proc/unsubscribe(datum/object)
	subscriber_object = null
	subscriber_delegate = null

/**
 * public
 *
 * Close the UI.
 *
 * optional can_be_suspended bool
 */
/datum/tgui_window/proc/close(can_be_suspended = TRUE, logout = FALSE)
	clear_oversized_payloads()
	if(!client)
		return
	if(can_be_suspended && can_be_suspended())
		#ifdef TGUI_DEBUGGING
		log_tgui(client, "[id]/close: suspending")
		#endif
		status = TGUI_WINDOW_READY
		send_message("suspend")
		// You would think that BYOND would null out client or make it stop passing istypes or, y'know, ANYTHING during
		// logout, but nope! It appears to be perfectly valid to call winset by every means we can measure in Logout,
		// and yet it causes a bad client runtime. To avoid that happening, we just have to know if we're in Logout or
		// not.
		if(!logout && client)
			winset(client, null, "mapwindow.map.focus=true")
		return
	#ifdef TGUI_DEBUGGING
	log_tgui(client, "[id]/close")
	#endif
	release_lock()
	status = TGUI_WINDOW_CLOSED
	message_queue = null
	// Do not close the window to give user some time
	// to read the error message.
	if(!fatally_errored)
		close_browser(client, "window=[id]")
		if(!logout && client)
			winset(client, null, "mapwindow.map.focus=true")

/**
 * public
 *
 * Sends a message to tgui window.
 *
 * required type string Message type
 * required payload list Message payload
 * optional force bool Send regardless of the ready status.
 */
/datum/tgui_window/proc/send_message(type, payload, force)
	if(!client)
		return
	send_raw_message(TGUI_CREATE_MESSAGE(type, payload), force)

/**
 * public
 *
 * Sends a raw payload to tgui window.
 *
 * required message string JSON+urlencoded blob to send.
 * optional force bool Send regardless of the ready status.
 */
/datum/tgui_window/proc/send_raw_message(message, force)
	if(!client)
		return
	// Place into queue if window is still loading
	if(!force && status != TGUI_WINDOW_READY)
		if(!message_queue)
			message_queue = list()
		message_queue += list(message)
		return
	to_target(client, output(message, is_browser \
		? "[id]:update" \
		: "[id].browser:update"))

/**
 * public
 *
 * Makes an asset available to use in tgui.
 *
 * required asset datum/asset
 *
 * return bool - TRUE if any assets had to be sent to the client
 */
// [SIERRA-EDIT] - TGUI - Batch local asset sending with a single browse_queue_flush and closed-window guards.
/datum/tgui_window/proc/send_assets(list/assets)
	if(!client || status == TGUI_WINDOW_CLOSED || !length(assets))
		return FALSE
	var/list/to_map = list()
	var/flush_queue = FALSE
	for(var/datum/asset/asset as anything in assets)
		if(!istype(asset))
			continue
		sent_assets |= list(asset)
		to_map += asset
		if(asset.send(client))
			flush_queue = TRUE
	if(flush_queue && client.asset_delivery_mode == ASSET_DELIVERY_LOCAL)
		client.browse_queue_flush()
		if(!client || status == TGUI_WINDOW_CLOSED)
			return flush_queue
	for(var/datum/asset/asset as anything in to_map)
		if(istype(asset, /datum/asset/spritesheet))
			var/datum/asset/spritesheet/spritesheet = asset
			send_message("asset/stylesheet", spritesheet.css_filename(client))
		send_message("asset/mappings", asset.get_url_mappings(client))
	return flush_queue

/datum/tgui_window/proc/send_asset(datum/asset/asset)
	if(!asset)
		return FALSE
	return send_assets(list(asset))
// [/SIERRA-EDIT]

/**
 * private
 *
 * Sends queued messages if the queue wasn't empty.
 */
/datum/tgui_window/proc/flush_message_queue()
	if(!client || !message_queue)
		return
	for(var/message in message_queue)
		to_target(client, output(message, is_browser \
			? "[id]:update" \
			: "[id].browser:update"))
	message_queue = null

/**
 * public
 *
 * Replaces the inline HTML content.
 *
 * required inline_html string HTML to inject
 */
/datum/tgui_window/proc/replace_html(inline_html = "")
	to_target(client, output(url_encode(inline_html), is_browser \
		? "[id]:replaceHtml" \
		: "[id].browser:replaceHtml"))

/**
 * private
 *
 * Callback for handling incoming tgui messages.
 */
/datum/tgui_window/proc/on_message(type, payload, href_list)
	if(type == "oversizedPayloadRequest" || type == "payloadChunk")
		return on_payload_message(type, payload)
	// [SIERRA-ADD] - TGUI - Handle CDN fallback before marking READY or flushing queued messages.
	if(type == "cdnFallback")
		return on_cdn_fallback(payload)
	// [/SIERRA-ADD]
	// Status can be READY if user has refreshed the window.
	if(type == "ready" && status == TGUI_WINDOW_READY)
		// Resend the assets
		// [SIERRA-EDIT] - TGUI - Batch resend and abort if the window closed during local flush.
		if(length(sent_assets))
			send_assets(sent_assets.Copy())
			if(!client || status == TGUI_WINDOW_CLOSED)
				return
		// [/SIERRA-EDIT]
	// Mark this window as fatally errored which prevents it from
	// being suspended.
	if(type == "log" && href_list["fatal"])
		fatally_errored = TRUE
	// Mark window as ready since we received this message from somewhere
	if(status != TGUI_WINDOW_READY)
		status = TGUI_WINDOW_READY
		flush_message_queue()
	// Pass message to UI that requested the lock
	if(locked && locked_by)
		var/prevent_default = locked_by.on_message(type, payload, href_list)
		if(prevent_default)
			return
	// Pass message to the subscriber
	else if(subscriber_object)
		var/prevent_default = call(
			subscriber_object,
			subscriber_delegate)(type, payload, href_list)
		if(prevent_default)
			return
	// If not locked, handle these message types
	switch(type)
		if("ping")
			send_message("ping/reply", payload)
		if("suspend")
			close(can_be_suspended = TRUE)
		if("close")
			close(can_be_suspended = FALSE)
		if("openLink")
			var/url = href_list["url"]
			if(istext(url))
				var/lower_url = lowertext(url)
				if(copytext(lower_url, 1, 8) == "http://" || copytext(lower_url, 1, 9) == "https://")
					to_target(client, link(url))
		if("cacheReloaded")
			// [SIERRA-EDIT] - TGUI - Reuse yield-safe reinitialize() on dev-server cache reload.
			reinitialize()
			// [/SIERRA-EDIT]

// [SIERRA-ADD] - TGUI - Reload active windows in two passes and close idle pooled windows on delivery mode change.
/client/proc/reload_tgui_windows_for_delivery_mode(allow_fatally_errored = FALSE)
	if(!tgui_windows)
		return
	var/list/to_reload = list()
	for(var/window_id in tgui_windows.Copy())
		var/datum/tgui_window/win = tgui_windows[window_id]
		if(QDELETED(win))
			continue
		if(!win.locked)
			if(win.status != TGUI_WINDOW_CLOSED)
				win.close(can_be_suspended = FALSE)
			continue
		if(win.prepare_fallback_reinit(allow_fatally_errored))
			to_reload += win
	// Pass 1: replace page HTML on all active windows before flushing per-window extra assets.
	for(var/datum/tgui_window/win as anything in to_reload)
		if(!src || !tgui_windows)
			return
		if(QDELETED(win) || !win.client || !win.locked || QDELETED(win.locked_by) || win.locked_by.closing)
			continue
		win.initialize_saved()
	// Pass 2: resend per-window extra assets in one batched flush per window.
	for(var/datum/tgui_window/win as anything in to_reload)
		if(!src || !tgui_windows)
			return
		if(QDELETED(win) || !win.client || win.status == TGUI_WINDOW_CLOSED || !win.locked)
			continue
		if(length(win.sent_assets))
			win.send_assets(win.sent_assets.Copy())

// Validate and apply monotone per-client CDN fallback.
/datum/tgui_window/proc/on_cdn_fallback(list/payload)
	if(!client || usr?.client != client || !locked || QDELETED(locked_by) || locked_by.closing || fatally_errored || !islist(payload))
		return FALSE
	if(client.asset_delivery_mode == ASSET_DELIVERY_LOCAL || !istype(SSassets.transport, /datum/asset_transport/webroot))
		return FALSE
	var/datum/asset_transport/webroot/webroot = SSassets.transport
	var/prev_mode = client.asset_delivery_mode
	var/next_mode = webroot.next_delivery_mode(prev_mode, payload["url"])
	if(isnull(next_mode))
		return FALSE
	var/client/C = client
	C.asset_delivery_mode = next_mode
	log_tgui(C, "Asset delivery fallback: mode [prev_mode] -> [next_mode]")
	C.reload_tgui_windows_for_delivery_mode(allow_fatally_errored = FALSE)
	return TRUE
// [/SIERRA-ADD]

/// Adapted from tgstation #90295; never assemble across owners or pool reuse.
/datum/tgui_window/proc/on_payload_message(type, list/payload)
	if(!islist(payload) || !client || usr?.client != client || !locked || QDELETED(locked_by) || locked_by.closing || locked_by.user != usr)
		return
	var/payload_id = payload["id"]
	if(!istext(payload_id) || !length(payload_id) || length(payload_id) > 64)
		return
	if(type == "oversizedPayloadRequest")
		var/allowed = create_oversized_payload(payload_id, payload["type"], payload["chunkCount"])
		send_message("oversizePayloadResponse", list("id" = payload_id, "allow" = allowed))
	else
		var/accepted = append_payload_chunk(payload_id, payload["index"], payload["chunk"])
		send_message("acknowlegePayloadChunk", list("id" = payload_id, "index" = payload["index"], "allow" = accepted))

/datum/tgui_window/proc/create_oversized_payload(payload_id, message_type, chunk_count)
	if(oversized_payloads[payload_id] || length(oversized_payloads) >= TGUI_PAYLOAD_QUEUE_LIMIT)
		return FALSE
	if(!istext(message_type) || copytext(message_type, 1, 5) != "act/" || length(message_type) > 64)
		return FALSE
	if(!isfinite(chunk_count) || chunk_count != round(chunk_count) || chunk_count < 1 || chunk_count > config.tgui_max_chunk_count)
		return FALSE
	oversized_payloads[payload_id] = list("type" = message_type, "count" = chunk_count, "chunks" = list(), "owner" = locked_by)
	renew_payload_timeout(payload_id)
	return TRUE

/datum/tgui_window/proc/renew_payload_timeout(payload_id)
	var/list/payload = oversized_payloads[payload_id]
	deltimer(payload["timeout"])
	payload["timeout"] = addtimer(new Callback(src, PROC_REF(remove_oversized_payload), payload_id), TGUI_PAYLOAD_TIMEOUT, TIMER_STOPPABLE)

/datum/tgui_window/proc/append_payload_chunk(payload_id, chunk_index, chunk)
	var/list/payload = oversized_payloads[payload_id]
	if(!payload || payload["owner"] != locked_by || !istext(chunk) || !length(chunk) || length(chunk) > TGUI_PAYLOAD_CHUNK_SIZE)
		return FALSE
	var/list/chunks = payload["chunks"]
	if(!isfinite(chunk_index) || chunk_index != length(chunks))
		return FALSE
	chunks += chunk
	if(length(chunks) >= payload["count"])
		return complete_oversized_payload(payload_id)
	renew_payload_timeout(payload_id)
	return TRUE

/datum/tgui_window/proc/complete_oversized_payload(payload_id)
	var/list/payload = oversized_payloads[payload_id]
	var/list/chunks = payload["chunks"]
	var/message_type = payload["type"]
	var/combined = chunks.Join()
	remove_oversized_payload(payload_id)
	if(!rustg_json_is_valid(combined))
		log_tgui(client, "Error: Invalid assembled JSON payload")
		return FALSE
	var/list/decoded
	try
		decoded = json_decode(combined)
	catch(var/exception/error)
		log_tgui(client, "Invalid assembled JSON payload: [error]")
		return FALSE
	if(!islist(decoded))
		return FALSE
	on_message(message_type, decoded, list("type" = message_type, "payload" = combined, "tgui" = TRUE, "window_id" = id))
	return TRUE

/datum/tgui_window/proc/remove_oversized_payload(payload_id)
	var/list/payload = oversized_payloads[payload_id]
	if(!payload)
		return
	deltimer(payload["timeout"])
	oversized_payloads -= payload_id

/datum/tgui_window/proc/clear_oversized_payloads()
	for(var/payload_id in oversized_payloads.Copy())
		remove_oversized_payload(payload_id)

/datum/tgui_window/VV_static()
	return ..() + list("id")
