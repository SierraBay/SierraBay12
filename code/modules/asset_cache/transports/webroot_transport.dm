/// CDN Webroot asset transport.
/datum/asset_transport/webroot
	name = "CDN Webroot asset transport"
	/// Successful checks, scoped to this transport and full destination path.
	var/list/verified_assets = list()

/datum/asset_transport/webroot/Load()
	if(validate_config(log = FALSE))
		load_existing_assets()

/// Processes thru any assets that were registered before we were loaded as a transport.
/datum/asset_transport/webroot/proc/load_existing_assets()
	verified_assets.Cut()
	for(var/asset_name in SSassets.cache)
		var/datum/asset_cache_item/ACI = SSassets.cache[asset_name]
		save_asset_to_webroot(ACI)
		CHECK_TICK

/// Register a browser asset with the asset cache system
/// We also save it to the CDN webroot at this step instead of waiting for send_assets()
/// asset_name - the identifier of the asset
/// asset - the actual asset file or an asset_cache_item datum.
/datum/asset_transport/webroot/register_asset(asset_name, asset)
	. = ..()
	var/datum/asset_cache_item/ACI = .

	if(istype(ACI) && ACI.hash)
		save_asset_to_webroot(ACI)

/// Saves the asset to the webroot taking into account namespaces and hashes.
/datum/asset_transport/webroot/proc/save_asset_to_webroot(datum/asset_cache_item/ACI)
	var/webroot = config.asset_cdn_webroot
	var/suffix = get_asset_suffex(ACI)
	if(!suffix)
		log_debug("ERROR: Webroot rejected an invalid asset path for [ACI?.name]")
		return FALSE
	var/newpath = "[webroot][suffix]"
	if(fexists(newpath))
		if(verified_assets[newpath] == ACI.hash || md5(file(newpath)) == ACI.hash)
			verified_assets[newpath] = ACI.hash
			return TRUE
	// A gzip sidecar alone does not guarantee delivery to clients requesting identity.
	if(!fcopy(ACI.resource, newpath))
		verified_assets -= newpath
		log_debug("ERROR: Webroot could not publish [ACI.name] to [newpath]")
		return FALSE
	verified_assets[newpath] = ACI.hash
	return TRUE

/// Returns a url for a given asset.
/// asset_name - Name of the asset.
/// asset_cache_item - asset cache item datum for the asset, optional, overrides asset_name
/// client - optional client or mob for per-client fallback modes
// [SIERRA-EDIT] - TGUI - Per-client primary/mirror/local URL resolution and fallback helpers.
/datum/asset_transport/webroot/get_asset_url(asset_name, datum/asset_cache_item/asset_cache_item, client/client)
	return get_asset_url_for_mode(asset_name, asset_cache_item, get_client_delivery_mode(client))

/datum/asset_transport/webroot/proc/is_local_excluded_asset(asset_name)
	var/static/list/local_excluded_assets = list("buttons.mp4" = TRUE, "loop.mp4" = TRUE)
	return !!local_excluded_assets[asset_name]

/datum/asset_transport/webroot/proc/get_cdn_base_url_for_mode(mode)
	if(mode == ASSET_DELIVERY_MIRROR)
		var/fallback = config.get_asset_cdn_fallback_url()
		return length(fallback) ? fallback : null
	if(mode == ASSET_DELIVERY_PRIMARY)
		return length(config.asset_cdn_url) ? config.asset_cdn_url : null
	return null

/datum/asset_transport/webroot/proc/get_asset_url_for_mode(asset_name, datum/asset_cache_item/asset_cache_item, mode = ASSET_DELIVERY_PRIMARY)
	if(!istype(asset_cache_item))
		asset_cache_item = SSassets.cache[asset_name]
	if(!istype(asset_cache_item))
		return null
	if(mode == ASSET_DELIVERY_LOCAL)
		// Lobby videos are never sent via browse_rsc, so keep them on an external URL.
		if(!is_local_excluded_asset(asset_cache_item.name) && !is_local_excluded_asset(asset_name))
			return get_local_asset_url(asset_name, asset_cache_item)
		mode = length(config.get_asset_cdn_fallback_url()) ? ASSET_DELIVERY_MIRROR : ASSET_DELIVERY_PRIMARY
	var/url = config.asset_cdn_url //config loading will handle making sure this ends in a /
	if(mode == ASSET_DELIVERY_MIRROR)
		var/fallback = config.get_asset_cdn_fallback_url()
		if(length(fallback))
			url = fallback
	var/suffix = get_asset_suffex(asset_cache_item)
	return suffix ? "[url][suffix]" : null

/datum/asset_transport/webroot/proc/filter_assets_for_mode(list/asset_list, mode = ASSET_DELIVERY_PRIMARY)
	var/list/filtered = list()
	if(!islist(asset_list))
		asset_list = list(asset_list)
	for(var/asset_name in asset_list)
		var/datum/asset_cache_item/ACI = asset_list[asset_name]
		if(!istype(ACI))
			ACI = SSassets.cache[asset_name]
		if(!ACI)
			filtered += asset_name //pass it on to base send_assets so it can output an error
			continue
		if(mode == ASSET_DELIVERY_LOCAL)
			if(!is_local_excluded_asset(ACI.name) && !is_local_excluded_asset(asset_name))
				filtered[asset_name] = ACI
		else if(ACI.legacy)
			filtered[asset_name] = ACI
	return filtered

/// Returns the next monotone delivery mode for a failed external CDN URL, or null to ignore.
/datum/asset_transport/webroot/proc/next_delivery_mode(current_mode, failed_url)
	if(current_mode == ASSET_DELIVERY_LOCAL || !istext(failed_url) || !length(failed_url) || length(failed_url) > 2048)
		return null
	if(!length(normalize_asset_cdn_url(failed_url)))
		return null
	var/expected_base = get_cdn_base_url_for_mode(current_mode)
	if(!length(expected_base))
		return null
	var/base_len = length(expected_base)
	if(length(failed_url) <= base_len || copytext(lowertext(failed_url), 1, base_len + 1) != lowertext(expected_base))
		return null
	if(current_mode == ASSET_DELIVERY_PRIMARY && length(config.get_asset_cdn_fallback_url()))
		return ASSET_DELIVERY_MIRROR
	return ASSET_DELIVERY_LOCAL
// [/SIERRA-EDIT]

/datum/asset_transport/webroot/proc/get_asset_suffex(datum/asset_cache_item/asset_cache_item)
	if(!istype(asset_cache_item) || !asset_cache_item.hash)
		return null
	var/base = ""
	var/filename = "asset.[asset_cache_item.hash][asset_cache_item.ext]"
	if(length(asset_cache_item.namespace))
		if(!safe_path_component(asset_cache_item.namespace))
			return null
		base = "namespaces/[asset_cache_item.namespace]/"
		if(!asset_cache_item.namespace_parent)
			filename = "[asset_cache_item.name]"
	if(!safe_path_component(filename))
		return null
	return base + filename

/// Published components are literal URL-safe filenames, never relative paths.
/datum/asset_transport/webroot/proc/safe_path_component(component)
	var/static/regex/safe_component = regex("^\[a-zA-Z0-9_.-]+$")
	return istext(component) && component != "." && component != ".." && safe_component.Find(component)


/// webroot asset sending - sends legacy assets normally, or non-lobby assets for local-fallback clients
// [SIERRA-EDIT] - TGUI - Allow lazy browse_rsc delivery exclusively for ASSET_DELIVERY_LOCAL clients.
/datum/asset_transport/webroot/send_assets(client/client, list/asset_list)
	. = FALSE
	if(!isclient(client))
		if(ismob(client))
			var/mob/M = client
			if(!M.client)
				return FALSE
			client = M.client
		else
			return ..(client, asset_list)
	var/list/to_send = filter_assets_for_mode(asset_list, client.asset_delivery_mode)
	if(length(to_send))
		. = ..(client, to_send)
// [/SIERRA-EDIT]


/// webroot slow asset sending - does nothing.
/datum/asset_transport/webroot/send_assets_slow(client/client, list/files, filerate)
	return FALSE

/datum/asset_transport/webroot/validate_config(log = TRUE)
	if(!config.asset_cdn_url)
		if(log)
			log_debug("ERROR: [type]: Invalid Config: asset_cdn_url")
		return FALSE
	if(!config.asset_cdn_webroot)
		if(log)
			log_debug("ERROR: [type]: Invalid Config: asset_cdn_webroot")
		return FALSE
	return TRUE
