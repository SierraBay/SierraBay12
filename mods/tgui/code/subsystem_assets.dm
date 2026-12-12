SUBSYSTEM_DEF(assets)
	name = "Assets"
	init_order = SS_INIT_ASSETS
	flags = SS_NO_FIRE
	var/list/datum/asset_cache_item/cache = list()
	var/list/preload = list()
	/// Only the explicit connection manifest, keyed by compiled resource identity (not basename).
	/// Rebuilt on world restart; mutable paths and generated assets are not cached here.
	var/list/client_resources = list()
	var/datum/asset_transport/transport = new()

/datum/controller/subsystem/assets/Initialize(timeofday)
	apply_configuration()
	load_assets()
	prepare_client_resources()
	prepare_asset_preload()
	for(var/client/player as anything in GLOB.clients)
		player.schedule_asset_preload()
	log_debug("Asset transport active: [transport.type] (requested: [config.asset_transport])")

/datum/controller/subsystem/assets/Recover()
	cache = SSassets.cache
	preload = SSassets.preload
	client_resources = SSassets.client_resources
	qdel(transport)
	transport = SSassets.transport

/datum/controller/subsystem/assets/proc/apply_configuration()
	var/newtransporttype = /datum/asset_transport
	if(config.asset_transport == "webroot")
		newtransporttype = /datum/asset_transport/webroot

	if(newtransporttype == transport.type)
		return

	var/datum/asset_transport/newtransport = new newtransporttype
	if(newtransport.validate_config())
		qdel(transport)
		transport = newtransport
	else
		qdel(newtransport)

	transport.rebuild_local_asset_index()
	transport.Load()

/datum/controller/subsystem/assets/proc/prepare_asset_preload()
	var/datum/asset/simple/common = get_asset_datum(/datum/asset/simple/nanoui_common)
	var/datum/asset/simple/tgui/frontend = get_asset_datum(/datum/asset/simple/tgui)
	preload = common.assets + frontend.assets

/datum/controller/subsystem/assets/proc/prepare_client_resources()
	for(var/resource in client_resource_files() + changelog_resource_files())
		var/resource_path = "[resource]"
		if(client_resources[resource])
			continue
		var/asset_name = copytext(resource_path, findlasttext(resource_path, "/") + 1)
		client_resources[resource] = register_asset(asset_name, resource)

/datum/controller/subsystem/assets/proc/load_assets()
	for(var/datum/asset/asset_type as anything in typesof(/datum/asset))
		if(asset_type == initial(asset_type._abstract) || is_abstract(asset_type))
			continue
		if(initial(asset_type.early))
			continue

		load_asset_datum(asset_type)
