/client
	// List of all asset filenames sent to this client by the asset cache, along with their assoicated md5s
	var/list/sent_assets = list()
	/// List of all completed blocking send jobs awaiting acknowledgement by send_asset
	var/list/completed_asset_jobs = list()
	/// Jobs currently waiting for a client acknowledgement.
	var/list/pending_asset_jobs = list()
	/// Last asset send job id.
	var/last_asset_job = 0
	var/last_completed_asset_job = 0

/// Process asset cache client topic calls for "asset_cache_confirm_arrival=[INT]"
/client/proc/asset_cache_confirm_arrival(job_id)
	var/asset_cache_job = round(text2num(job_id))

	// because we skip the limiter, we have to make sure this is a valid arrival and
	// not somebody tricking us into letting them append to a list without limit.
	if (pending_asset_jobs?["[asset_cache_job]"] && !(completed_asset_jobs["[asset_cache_job]"]))
		completed_asset_jobs["[asset_cache_job]"] = TRUE
		last_completed_asset_job = max(last_completed_asset_job, asset_cache_job)
	else
		return asset_cache_job || TRUE


/client/proc/accept_preloaded_asset(datum/asset_cache_item/item, list/preloaded_assets, is_webroot)
	var/static/list/blocked_exts = list(".js", ".jsm", ".htm", ".html")
	if(!istype(item))
		return FALSE
	if(is_webroot && !item.legacy)
		return FALSE
	if(lowertext(item.ext) in blocked_exts)
		return FALSE
	var/local_name = (item.legacy || item.keep_local_name || (item.namespace && !item.namespace_parent) || SSassets.transport.dont_mutate_filenames) ? item.name : "asset.[item.hash][item.ext]"
	if(preloaded_assets[local_name] != item.hash)
		return FALSE
	sent_assets[local_name] = item.hash
	return TRUE

/// Process asset cache client topic calls for "asset_cache_preload_data=[HTML+JSON_STRING]
/client/proc/asset_cache_preload_data(data)
	if(!istext(data) || length(data) > 1048576)
		return
	var/list/preloaded_assets
	try
		preloaded_assets = json_decode(data)
	catch(var/exception/error)
		log_tgui(src, "Invalid asset preload JSON: [error]")
		return
	if(!islist(preloaded_assets))
		return
	var/is_webroot = istype(SSassets.transport, /datum/asset_transport/webroot)
	var/list/unmatched = list()
	// Accept only cache entries known to this server; executable resources reload.
	for(var/local_name in preloaded_assets)
		var/datum/asset_cache_item/item = SSassets.cache[local_name]
		if(item)
			accept_preloaded_asset(item, preloaded_assets, is_webroot)
		else
			unmatched[local_name] = preloaded_assets[local_name]
	if(!length(unmatched) || is_webroot)
		return
	for(var/asset_name in SSassets.cache)
		accept_preloaded_asset(SSassets.cache[asset_name], unmatched, FALSE)



/// Updates the client side stored html/json combo file used to keep track of what assets the client has between restarts/reconnects.
/client/proc/asset_cache_update_json(verify = FALSE, list/new_assets = list())
	if (!islist(new_assets))
		var/datum/asset_cache_item/item = SSassets.cache[new_assets]
		new_assets = item ? list("[new_assets]" = item.hash) : list()
	var/delay = connection_time + 10 SECONDS - world.time
	if(delay > 0) // Preserve the old file for preload, but do not lose the pending write.
		addtimer(new Callback(src, PROC_REF(asset_cache_update_json), verify, new_assets), delay, TIMER_UNIQUE|TIMER_OVERRIDE)
		return

	// JSON must bypass show_browser's UTF-8 HTML wrapper.
	to_target(src, browse(json_encode(new_assets|sent_assets), "file=asset_data.json&display=0"))

/// Blocks until all currently sending browser assets have been sent.
/// Due to byond limitations, this proc will sleep for 1 client round trip even if the client has no pending asset sends.
/// This proc will return an untrue value if it had to return before confirming the send, such as timeout or the client going away.
/client/proc/browse_queue_flush(timeout = 50)
	var/job = ++last_asset_job
	pending_asset_jobs["[job]"] = TRUE
	var/t = 0
	var/timeout_time = timeout
	show_browser(src, {"<script>window.location.href='?asset_cache_confirm_arrival=[job]'</script>"}, "window=asset_cache_browser")

	while(src && completed_asset_jobs && !completed_asset_jobs["[job]"] && t < timeout_time) // Reception is handled in Topic()
		stoplag(1) // Lock up the caller until this is received.
		t++
	var/confirmed = !!completed_asset_jobs?["[job]"]
	if(completed_asset_jobs)
		completed_asset_jobs -= "[job]"
	if(pending_asset_jobs)
		pending_asset_jobs -= "[job]"
	return confirmed
