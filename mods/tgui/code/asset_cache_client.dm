#define ASSET_RESTORE_TIMEOUT (15 SECONDS)
#define ASSET_RESTORE_PACKET_BYTES 1500
#define ASSET_RESTORE_TOTAL_BYTES (1024 * 1024)
#define ASSET_RESTORE_TOTAL_ENTRIES 8192
#define ASSET_RESTORE_PACKET_ENTRIES 64
#define ASSET_DELIVERY_TIMEOUT (5 SECONDS)

/datum/asset_delivery
	var/id
	var/list/assets = list()
	/// Null while waiting, then TRUE for acknowledgement or FALSE for timeout.
	var/confirmed
	var/timeout_timer

/client
	/// Local filenames and hashes restored from the manifest or acknowledged by the client.
	var/list/sent_assets = list()
	var/datum/asset_delivery/queued_asset_delivery
	var/datum/asset_delivery/active_asset_delivery
	var/last_asset_job = 0
	var/asset_cache_controls_ready = FALSE
	var/asset_delivery_browser = "asset_cache_browser"
	var/asset_restore_browser = "asset_restore_browser"
	var/asset_restore_session
	var/asset_restore_sequence = 1
	var/asset_restore_bytes = 0
	var/asset_restore_entries = 0
	var/asset_restore_timer
	var/asset_restore_deadline
	var/asset_restore_finished = FALSE
	var/asset_manifest_dirty = FALSE
	var/datum/asset_transport/preloaded_transport
	var/asset_preload_running = FALSE

/// Custom skins may lack either of the built-in controls.
/client/proc/prepare_asset_cache_controls()
	if(asset_cache_controls_ready)
		return
	if(winexists(src, asset_delivery_browser) != "BROWSER")
		asset_delivery_browser = "sierra_asset_delivery"
	if(winexists(src, asset_restore_browser) != "BROWSER")
		asset_restore_browser = "sierra_asset_restore"
	if(asset_delivery_browser == "sierra_asset_delivery" || asset_restore_browser == "sierra_asset_restore")
		winclone(src, "window", "sierra_asset_controls")
		winset(src, "sierra_asset_controls", "is-visible=false")
		for(var/control in list(asset_delivery_browser, asset_restore_browser))
			if(winexists(src, control) != "BROWSER")
				winset(src, control, "parent=sierra_asset_controls;type=browser;size=1x1;is-visible=false")
	asset_cache_controls_ready = TRUE

/client/proc/start_asset_cache_restore()
	if(asset_restore_session || asset_restore_finished)
		return
	asset_restore_session = md5("[world.realtime]:[rand(1, 1000000000)]:\ref[src]")
	prepare_asset_cache_controls()
	if(!src || !asset_restore_session)
		return
	asset_restore_deadline = world.time + ASSET_RESTORE_TIMEOUT
	asset_restore_timer = addtimer(new Callback(src, PROC_REF(finish_asset_cache_restore)), ASSET_RESTORE_TIMEOUT, TIMER_STOPPABLE)
	var/html = file2text('mods/tgui/resources/validate_assets.html')
	html = replacetext(html, "ASSET_RESTORE_SETTINGS", json_encode(list(
		"session" = asset_restore_session,
		"packetBytes" = ASSET_RESTORE_PACKET_BYTES,
		"packetEntries" = ASSET_RESTORE_PACKET_ENTRIES,
		"totalBytes" = ASSET_RESTORE_TOTAL_BYTES,
		"totalEntries" = ASSET_RESTORE_TOTAL_ENTRIES,
	)))
	show_browser(src, html, "window=[asset_restore_browser]")

/client/proc/finish_asset_cache_restore()
	if(asset_restore_finished)
		return
	cancel_asset_cache_restore()
	asset_restore_finished = TRUE
	show_browser(src, null, "window=[asset_restore_browser]")
	if(asset_manifest_dirty)
		schedule_asset_manifest_update()
	schedule_asset_preload()

/client/proc/cancel_asset_cache_restore()
	asset_restore_session = null
	asset_restore_deadline = null
	asset_restore_bytes = 0
	asset_restore_entries = 0
	if(asset_restore_timer)
		deltimer(asset_restore_timer)
		asset_restore_timer = null

/client/proc/asset_cache_preload_data(list/request)
	if(!asset_restore_session || request["asset_restore"] != asset_restore_session || request["sequence"] != "[asset_restore_sequence]")
		return
	if(world.time >= asset_restore_deadline || request["done"] == "1")
		finish_asset_cache_restore()
		return
	var/data = request["asset_cache_preload_data"]
	if(!istext(data) || length(data) > ASSET_RESTORE_PACKET_BYTES)
		return
	asset_restore_bytes += length(data)
	if(asset_restore_bytes > ASSET_RESTORE_TOTAL_BYTES || !restore_asset_packet(data))
		finish_asset_cache_restore()
		return
	var/sequence = asset_restore_sequence++
	to_target(src, output("[sequence]", "[asset_restore_browser]:assetChunkAccepted"))

/client/proc/restore_asset_packet(data)
	var/list/entries
	try
		entries = json_decode(data)
	catch
		return FALSE
	if(!islist(entries) || copytext(data, 1, 2) != "{" || !length(entries) || length(entries) > ASSET_RESTORE_PACKET_ENTRIES)
		return FALSE
	asset_restore_entries += length(entries)
	if(asset_restore_entries > ASSET_RESTORE_TOTAL_ENTRIES)
		return FALSE
	for(var/local_name in entries)
		var/hash = entries[local_name]
		if(!length(local_name) || !istext(hash) || length(hash) != 32)
			return FALSE
	for(var/local_name in entries)
		var/hash = entries[local_name]
		if(!sent_assets[local_name] && !queued_asset_delivery?.assets[local_name] && !active_asset_delivery?.assets[local_name] && SSassets.transport.find_local_asset(local_name, hash))
			sent_assets[local_name] = hash
	return TRUE

/client/proc/schedule_asset_manifest_update()
	asset_manifest_dirty = TRUE
	if(asset_restore_finished)
		addtimer(new Callback(src, PROC_REF(asset_cache_update_json)), 1 SECONDS, TIMER_UNIQUE)

/client/proc/asset_cache_update_json()
	if(!asset_manifest_dirty || !asset_restore_finished || !sent_assets)
		return
	asset_manifest_dirty = FALSE
	// JSON must bypass show_browser's HTML wrapper.
	to_target(src, browse(json_encode(sent_assets), "file=asset_data.json&display=0"))

/client/proc/queue_asset_delivery(local_name, datum/asset_cache_item/item)
	var/datum/asset_delivery/delivery = queued_asset_delivery
	if(!delivery)
		delivery = new
		queued_asset_delivery = delivery
		addtimer(new Callback(src, PROC_REF(start_asset_delivery)), 1, TIMER_UNIQUE)
	delivery.assets[local_name] = item.hash
	if(sent_assets[local_name])
		sent_assets -= local_name
		schedule_asset_manifest_update()
	send_rsc(src, item.resource, local_name)

/client/proc/start_asset_delivery()
	if(active_asset_delivery || !queued_asset_delivery || !sent_assets)
		return
	var/datum/asset_delivery/delivery = queued_asset_delivery
	queued_asset_delivery = null
	active_asset_delivery = delivery
	delivery.id = "[++last_asset_job]"
	prepare_asset_cache_controls()
	if(!src || active_asset_delivery != delivery)
		return
	delivery.timeout_timer = addtimer(new Callback(src, PROC_REF(finish_asset_delivery), delivery.id, FALSE), ASSET_DELIVERY_TIMEOUT, TIMER_STOPPABLE)
	show_browser(src, {"<script>window.location.href='?asset_cache_confirm_arrival=[delivery.id]'</script>"}, "window=[asset_delivery_browser]")

/client/proc/asset_cache_confirm_arrival(job_id)
	finish_asset_delivery(job_id, TRUE)

/client/proc/finish_asset_delivery(job_id, confirmed)
	var/datum/asset_delivery/delivery = active_asset_delivery
	if(!delivery || delivery.id != job_id)
		return
	active_asset_delivery = null
	deltimer(delivery.timeout_timer)
	delivery.confirmed = confirmed
	if(confirmed)
		for(var/local_name in delivery.assets)
			if(!queued_asset_delivery?.assets[local_name])
				sent_assets[local_name] = delivery.assets[local_name]
		schedule_asset_manifest_update()
	delivery.assets = null
	start_asset_delivery()

/// Wait for the markers covering the current queue. Nonblocking callers share the same markers.
/client/proc/browse_queue_flush(timeout = ASSET_DELIVERY_TIMEOUT)
	start_asset_delivery()
	var/datum/asset_delivery/active = active_asset_delivery
	var/datum/asset_delivery/queued = queued_asset_delivery
	var/deadline = world.time + timeout
	while(src && sent_assets && world.time < deadline)
		if((!active || !isnull(active.confirmed)) && (!queued || !isnull(queued.confirmed)))
			break
		stoplag(1)
	return src && sent_assets && (!active || active.confirmed) && (!queued || queued.confirmed)

/client/proc/clear_asset_cache_state()
	cancel_asset_cache_restore()
	if(active_asset_delivery?.timeout_timer)
		deltimer(active_asset_delivery.timeout_timer)
	preloaded_transport = null
	sent_assets = null
	queued_asset_delivery = null
	active_asset_delivery = null

/client/proc/schedule_asset_preload()
	if(!asset_restore_finished || !config.asset_simple_preload || !length(SSassets.preload))
		return
	if(!asset_preload_running && preloaded_transport != SSassets.transport)
		addtimer(new Callback(src, PROC_REF(preload_common_assets)), rand(1 SECONDS, 3 SECONDS), TIMER_UNIQUE)

/client/proc/preload_common_assets()
	if(asset_preload_running || !sent_assets || !config.asset_simple_preload)
		return
	var/datum/asset_transport/transport = SSassets.transport
	if(preloaded_transport == transport)
		return
	preloaded_transport = transport
	asset_preload_running = TRUE
	transport.send_assets_slow(src, SSassets.preload)
	if(src && sent_assets)
		asset_preload_running = FALSE
		schedule_asset_preload()

#undef ASSET_RESTORE_TIMEOUT
#undef ASSET_RESTORE_PACKET_BYTES
#undef ASSET_RESTORE_TOTAL_BYTES
#undef ASSET_RESTORE_TOTAL_ENTRIES
#undef ASSET_RESTORE_PACKET_ENTRIES
#undef ASSET_DELIVERY_TIMEOUT
