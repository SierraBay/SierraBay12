#define ASSET_CACHE_TELL_CLIENT_AMOUNT 8
#define SLOW_ASSET_SEND_RATE 6


/// Base browse_rsc asset transport
/datum/asset_transport
	var/name = "Simple browse_rsc asset transport"
	var/list/local_assets = list()
	var/list/indexed_asset_keys = list()
	var/indexed_filename_mode = FALSE
	/// Don't mutate the filename of assets when sending via browse_rsc.
	/// This is to make it easier to debug issues with assets, and allow server operators to bypass issues that make it to production.
	/// If turning this on fixes asset issues, something isn't using get_asset_url and the asset isn't marked legacy, fix one of those.
	var/dont_mutate_filenames = FALSE

/// Called when the transport changes.
/datum/asset_transport/proc/Load()
	for(var/client/player as anything in GLOB.clients)
		player.schedule_asset_preload()

/**
 * Register a browser asset with the asset cache system.
 * returns a /datum/asset_cache_item.
 * mutiple calls to register the same asset under the same asset_name return the same datum.
 *
 * Arguments:
 * * asset_name - the identifier of the asset.
 * * asset - the actual asset file (or an asset_cache_item datum).
 * * file_hash - optional, a hash of the contents of the asset files contents. used so asset_cache_item doesnt have to hash it again
 * * dmi_file_path - optional, means that the given asset is from the rsc and thus we dont need to do some expensive operations
 */
/datum/asset_transport/proc/register_asset(asset_name, asset, file_hash, dmi_file_path, legacy = FALSE, keep_local_name = FALSE)
	var/datum/asset_cache_item/ACI = asset
	if (!istype(ACI))
		ACI = new(asset_name, asset, file_hash, dmi_file_path)
		if (!ACI || !ACI.hash)
			CRASH("ERROR: Invalid asset: [asset_name]:[asset]:[ACI]")
	ACI.legacy ||= legacy
	ACI.keep_local_name ||= keep_local_name
	ensure_local_asset_index()
	remove_local_asset(asset_name)
	if (SSassets.cache[asset_name])
		var/datum/asset_cache_item/OACI = SSassets.cache[asset_name]
		OACI.legacy = ACI.legacy = (ACI.legacy|OACI.legacy)
		OACI.keep_local_name = ACI.keep_local_name = (ACI.keep_local_name|OACI.keep_local_name)
		OACI.namespace_parent = ACI.namespace_parent = (ACI.namespace_parent | OACI.namespace_parent)
		OACI.namespace = OACI.namespace || ACI.namespace
		if (OACI.hash != ACI.hash)
			var/error_msg = "ERROR: new asset added to the asset cache with the same name as another asset: [asset_name] existing asset hash: [OACI.hash] new asset hash:[ACI.hash]"
			stack_trace(error_msg)
			log_asset(error_msg)
		else
			index_local_asset(asset_name, OACI)
			if (length(ACI.namespace))
				return ACI
			return OACI

	SSassets.cache[asset_name] = ACI
	index_local_asset(asset_name, ACI)
	return ACI

/// Immediately removes an asset from the asset cache.
/datum/asset_transport/proc/unregister_asset(asset_name)
	remove_local_asset(asset_name)
	SSassets.cache -= asset_name

/// Returns a url for a given asset.
/// asset_name - Name of the asset.
/// asset_cache_item - asset cache item datum for the asset, optional, overrides asset_name
/datum/asset_transport/proc/get_asset_url(asset_name, datum/asset_cache_item/asset_cache_item)
	if (!istype(asset_cache_item))
		asset_cache_item = SSassets.cache[asset_name]
	return url_encode(get_local_asset_name(asset_cache_item))

/datum/asset_transport/proc/get_local_asset_name(datum/asset_cache_item/item)
	if(dont_mutate_filenames || item.legacy || item.keep_local_name || (item.namespace && !item.namespace_parent))
		return item.name
	return "asset.[item.hash][item.ext]"

/datum/asset_transport/proc/uses_browse_rsc(datum/asset_cache_item/item)
	return TRUE

/datum/asset_transport/proc/ensure_local_asset_index()
	if(indexed_filename_mode != dont_mutate_filenames)
		rebuild_local_asset_index()

/datum/asset_transport/proc/rebuild_local_asset_index()
	indexed_filename_mode = dont_mutate_filenames
	local_assets.Cut()
	indexed_asset_keys.Cut()
	for(var/asset_name in SSassets.cache)
		index_local_asset(asset_name, SSassets.cache[asset_name])

/datum/asset_transport/proc/index_local_asset(asset_name, datum/asset_cache_item/item)
	var/static/list/blocked_exts = list(".js", ".jsm", ".htm", ".html")
	if(!uses_browse_rsc(item) || (lowertext(item.ext) in blocked_exts))
		return
	var/key = "[item.hash][get_local_asset_name(item)]"
	LAZYDISTINCTADD(local_assets[key], asset_name)
	indexed_asset_keys[asset_name] = key

/datum/asset_transport/proc/remove_local_asset(asset_name)
	var/key = indexed_asset_keys[asset_name]
	if(!key)
		return
	LAZYREMOVE(local_assets[key], asset_name)
	indexed_asset_keys -= asset_name
	if(!local_assets[key])
		local_assets -= key

/datum/asset_transport/proc/find_local_asset(local_name, hash)
	ensure_local_asset_index()
	var/list/candidates = local_assets["[hash][local_name]"]
	if(length(candidates))
		var/datum/asset_cache_item/item = SSassets.cache[candidates[1]]
		if(item?.hash == hash)
			return item


/// Sends a list of browser assets to a client
/// client - a client or mob
/// asset_list - A list of asset filenames to be sent to the client. Can optionally be assoicated with the asset's asset_cache_item datum.
/// Returns TRUE if any requested assets are awaiting acknowledgement.
/datum/asset_transport/proc/send_assets(client/client, list/asset_list)
	return queue_assets(client, asset_list)

/datum/asset_transport/proc/queue_assets(client/client, list/asset_list, fail_if_missing = FALSE)
	if (!istype(client))
		if (ismob(client))
			var/mob/our_mob = client
			if (our_mob.client)
				client = our_mob.client
			else //no stacktrace because this will mainly happen because the client went away
				return
		else
			CRASH("Invalid argument: client: `[client]`")
	if (!islist(asset_list))
		asset_list = list(asset_list)
	if(!client.sent_assets)
		return FALSE
	var/list/unreceived
	var/awaiting_delivery = FALSE
	for(var/asset_name in asset_list)
		var/datum/asset_cache_item/item = asset_list[asset_name]
		if(!istype(item))
			item = SSassets.cache[asset_name]
		if(!item?.resource)
			log_asset("ERROR: cannot send asset [asset_name]: no registered resource")
			if(fail_if_missing)
				return null
			continue
		if(!uses_browse_rsc(item))
			continue
		var/local_name = get_local_asset_name(item)
		if(client.sent_assets[local_name] == item.hash)
			continue
		var/pending = client.queued_asset_delivery?.assets[local_name] || client.active_asset_delivery?.assets[local_name]
		if(pending == item.hash)
			awaiting_delivery = TRUE
			continue
		LAZYSET(unreceived, local_name, item)

	if(length(unreceived) >= ASSET_CACHE_TELL_CLIENT_AMOUNT)
		to_chat(client, "Sending Resources...")
	for(var/local_name in unreceived)
		client.queue_asset_delivery(local_name, unreceived[local_name])
	return awaiting_delivery || length(unreceived) > 0


/// Verifies the requested versions after waiting, including fixed names replaced by another send.
/datum/asset_transport/proc/asset_batch_available(client/target, list/assets)
	for(var/asset_name in assets)
		var/datum/asset_cache_item/item = assets[asset_name]
		if(!istype(item))
			item = SSassets.cache[asset_name]
		if(!item?.resource || (uses_browse_rsc(item) && target.sent_assets?[get_local_asset_name(item)] != item.hash))
			return FALSE
	return TRUE

/// Precache files without clogging up the browse() queue, used for passively sending files on connection start.
/datum/asset_transport/proc/send_assets_slow(client/client, list/files, filerate = SLOW_ASSET_SEND_RATE)
	if(ismob(client))
		var/mob/user = client
		client = user.client
	var/list/batch = list()
	filerate = max(1, filerate || SLOW_ASSET_SEND_RATE)
	for(var/asset_name in files)
		if(!client?.sent_assets || QDELETED(src) || src != SSassets.transport)
			return
		var/datum/asset_cache_item/item = SSassets.cache[asset_name]
		if(!item || client.sent_assets[get_local_asset_name(item)] == item.hash)
			continue
		batch[asset_name] = item
		if(length(batch) < filerate)
			continue
		if(send_assets(client, batch) && !client.browse_queue_flush())
			return
		batch.Cut()
		stoplag(0)
	if(length(batch))
		send_assets(client, batch)


/// Check the config is valid to load this transport
/// Returns TRUE or FALSE
/datum/asset_transport/proc/validate_config(log = TRUE)
	return TRUE

#undef ASSET_CACHE_TELL_CLIENT_AMOUNT
#undef SLOW_ASSET_SEND_RATE
