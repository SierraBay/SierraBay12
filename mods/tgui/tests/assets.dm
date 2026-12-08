/datum/unit_test/tgui_assets
	name = "TGUI: shared asset cache, frontend bundles and legacy consumers"

/datum/asset_transport/tgui_test
	var/invalid_asset_names = 0
	var/send_batches = 0
	var/list/sent_names = list()

/datum/asset_transport/tgui_test/send_assets(client/client, list/asset_list)
	send_batches++
	for(var/asset_name in asset_list)
		if(!istext(asset_name) || !length(asset_name))
			invalid_asset_names++
		else
			sent_names[asset_name] = TRUE
	return FALSE

/datum/unit_test/tgui_assets/start_test()
	var/datum/asset/simple/tgui/frontend = get_asset_datum(/datum/asset/simple/tgui)
	var/list/mappings = frontend.get_url_mappings()
	for(var/asset_name in list("tgui.bundle.js", "tgui.bundle.css"))
		var/datum/asset_cache_item/item = SSassets.cache[asset_name]
		if(!item?.resource || !item.hash || !mappings[asset_name])
			fail("Frontend resource [asset_name] is missing from the shared cache.")
	var/datum/asset/simple/common = get_asset_datum(/datum/asset/simple/nanoui_common)
	var/datum/asset/simple/templates = get_asset_datum(/datum/asset/simple/nanoui_templates)
	if(!length(common.assets) || !length(templates.assets))
		fail("NanoUI assets were not registered.")
	check_nanoui_sources()
	check_modular_templates(templates)
	var/datum/asset/simple/maps = get_asset_datum(/datum/asset/simple/nanomaps)
	for(var/asset_name in maps.assets)
		if(!text_ends_with(asset_name, ".png"))
			fail("Native map mappings contain a legacy library instead of an image.")
	var/datum/asset/simple/tgui_panel/panel = get_asset_datum(/datum/asset/simple/tgui_panel)
	var/list/panel_mappings = panel.get_url_mappings()
	for(var/asset_name in list("tgui-panel.bundle.js", "tgui-panel.bundle.css"))
		var/datum/asset_cache_item/item = SSassets.cache[asset_name]
		if(!item?.resource || !item.hash || !panel_mappings[asset_name])
			fail("Panel resource [asset_name] is missing from the shared cache.")
	var/datum/asset_transport/original_transport = SSassets.transport
	var/datum/asset_transport/tgui_test/test_transport = new
	SSassets.transport = test_transport
	get_asset_datum(/datum/asset/nanoui).send(null, list(templates.assets[1]))
	SSassets.transport = original_transport
	if(test_transport.invalid_asset_names || test_transport.send_batches != 1)
		fail("NanoUI selective send sends an invalid name or splits resources across batches.")
	var/datum/asset/simple/designs = get_asset_datum(/datum/asset/simple/sierra_designs)
	if(!test_transport.sent_names[common.assets[1]] || !test_transport.sent_names[templates.assets[1]])
		fail("NanoUI selective send lost common assets or the requested template.")
	if((length(templates.assets) > 1 && test_transport.sent_names[templates.assets[2]]) || (length(designs.assets) && test_transport.sent_names[designs.assets[1]]))
		fail("NanoUI selective send included unrelated templates or design icons.")
	qdel(test_transport)
	var/datum/asset_cache_item/first = register_asset("tgui_unit_test.txt", 'mods/tgui/frontend/public/tgui.html')
	var/datum/asset_cache_item/second = register_asset("tgui_unit_test.txt", 'mods/tgui/frontend/public/tgui.html')
	if(first != second || SSassets.cache["tgui_unit_test.txt"] != first)
		fail("Compatibility registration created a second cache entry.")
	var/datum/asset_transport/simple = new
	if(!first.legacy || !first.keep_local_name || simple.get_asset_url("tgui_unit_test.txt") != "tgui_unit_test.txt")
		fail("Fixed-name browser assets lost their compatibility name.")
	qdel(simple)
	var/datum/asset_transport/webroot/cdn = new
	if(cdn.get_asset_suffex(first) != "[copytext(first.hash, 1, 3)]/asset.[first.hash].txt")
		fail("CDN URLs do not use the registered content hash.")
	check_webroot(cdn, first)
	qdel(cdn)
	SSassets.cache -= "tgui_unit_test.txt"
	qdel(first)
	check_spritesheets()
	check_early_assets_and_icon_ref_map()
	check_icon_and_rustg_helpers()
	check_all_spritesheets()
	if(!reported)
		pass("TGUI, NanoUI and existing chat share registered assets.")
	return TRUE

/datum/asset/spritesheet/tgui_test
	_abstract = /datum/asset/spritesheet/tgui_test
	name = "tgui-unit-legacy"
	var/color_override = "#ffffff"

/datum/asset/spritesheet/tgui_test/create_spritesheets()
	Insert("ash", 'icons/obj/ash.dmi', "ash")

/datum/asset/spritesheet/tgui_test/ModifyInserted(icon/pre_asset)
	pre_asset.Blend(color_override, ICON_MULTIPLY)
	return pre_asset

/datum/asset/spritesheet_batched/tgui_test
	_abstract = /datum/asset/spritesheet_batched/tgui_test
	name = "tgui-unit-batched"
	force_cache = TRUE

/datum/asset/spritesheet_batched/tgui_test/create_spritesheets()
	insert_icon("ash", uni_icon(file("data/spritesheets/tgui-unit-input.dmi"), "ash"))

/datum/unit_test/tgui_assets/proc/check_spritesheets()
	var/was_caching = config.cache_assets
	config.cache_assets = TRUE
	var/datum/asset/spritesheet/tgui_test/legacy = new
	var/first_mapping = legacy.get_serialized_url_mappings()
	legacy.unregister()
	var/datum/asset/spritesheet/tgui_test/legacy_cached = new
	if(!legacy_cached.fully_generated || !length(legacy_cached.cached_spritesheets_needed))
		fail("The legacy spritesheet did not load its generated cache.")
	legacy_cached.color_override = "#ff0000"
	legacy_cached.regenerate()
	if(legacy_cached.get_serialized_url_mappings() == first_mapping)
		fail("Legacy spritesheet regeneration did not update its URLs.")
	legacy_cached.unregister()
	fdel(legacy_cached.css_cache_filename())
	fdel(legacy_cached.data_cache_filename())
	for(var/size_id in legacy_cached.sizes)
		fdel("[ASSET_CROSS_ROUND_CACHE_DIRECTORY]/spritesheet.[legacy_cached.name]_[size_id].png")
	GLOB.asset_datums -= legacy_cached.type
	qdel(legacy)
	qdel(legacy_cached)
	config.cache_assets = was_caching
	check_batched_spritesheet()

/datum/unit_test/tgui_assets/proc/check_batched_spritesheet()
	var/input_path = "data/spritesheets/tgui-unit-input.dmi"
	var/icon/source = icon('icons/obj/ash.dmi', "ash")
	var/icon/input = icon()
	input.Insert(source, "ash")
	fdel(input_path)
	fcopy(input, input_path)

	var/datum/asset/spritesheet_batched/tgui_test/sheet = new
	if(sheet.fully_generated || !(sheet in SSasset_loading.generate_queue))
		fail("The batched spritesheet was not queued for deferred generation.")
	sheet.queued_generation()
	get_asset_datum(sheet.type)
	var/list/first_mappings = sheet.get_url_mappings()
	if(!sheet.fully_generated || length(first_mappings) != 2 || !sheet.icon_class_name("ash"))
		fail("The first request did not receive the generated CSS and PNG.")
	var/datum/asset/spritesheet_batched/tgui_test/cached = new
	cached.ensure_ready()
	if(isnull(cached.cache_result) || cached.cache_result || cached.css_filename() != sheet.css_filename())
		fail("IconForge did not reuse the valid cache.")

	for(var/asset_name in first_mappings)
		SSassets.transport.unregister_asset(asset_name)
	rustg_iconforge_cleanup()
	var/icon/alternate = icon('icons/obj/ashtray.dmi', "ashtray")
	input = icon()
	input.Insert(alternate, "ash")
	fdel(input_path)
	fcopy(input, input_path)
	var/datum/asset/spritesheet_batched/tgui_test/changed = new
	changed.ensure_ready()
	if(!changed.cache_result)
		fail("Changing the source DMI did not invalidate the IconForge cache.")
	if(changed.css_filename() == first_mappings["spritesheet_[sheet.name].css"])
		fail("Changing the source DMI did not change the IconForge sheet's URL.")

	var/list/changed_mappings = changed.get_url_mappings()
	for(var/asset_name in changed_mappings)
		SSassets.transport.unregister_asset(asset_name)
	for(var/size_id in sheet.sizes | changed.sizes)
		fdel("data/spritesheets/[sheet.name]_[size_id].png")
	fdel("data/spritesheets/spritesheet_[sheet.name].css")
	fdel("[ASSET_CROSS_ROUND_SMART_CACHE_DIRECTORY]/spritesheet_cache.[sheet.name].json")
	fdel(input_path)
	GLOB.asset_datums -= sheet.type
	qdel(sheet)
	qdel(cached)
	qdel(changed)

/datum/unit_test/tgui_assets/proc/check_webroot(datum/asset_transport/webroot/cdn, datum/asset_cache_item/item)
	var/old_root = config.asset_cdn_webroot
	var/old_url = config.asset_cdn_url
	config.asset_cdn_webroot = "data/tgui-test-webroot/"
	config.asset_cdn_url = "http://localhost/tgui-test/"
	var/suffix = cdn.get_asset_suffex(item)
	var/path = "[config.asset_cdn_webroot][suffix]"
	fdel(path)
	if(!cdn.save_asset_to_webroot(item) || rustg_hash_file(RUSTG_HASH_MD5, path) != item.hash)
		fail("Webroot did not publish the asset at its sharded URL.")
	rustg_file_write("stale", path)
	cdn.verified_assets.Cut()
	if(!cdn.save_asset_to_webroot(item) || rustg_hash_file(RUSTG_HASH_MD5, path) != item.hash)
		fail("Webroot did not replace stale contents at its sharded URL.")
	if(cdn.get_asset_url(asset_cache_item = item) != "[config.asset_cdn_url][suffix]")
		fail("The webroot URL did not match the published file.")
	fdel(path)
	config.asset_cdn_webroot = old_root
	config.asset_cdn_url = old_url

/datum/unit_test/tgui_assets/proc/check_nanoui_sources()
	var/list/paths = list(
		"nano/js/libraries.min.js", "nano/js/nano_base_helpers.js", "nano/js/nano_base_callbacks.js", "nano/js/nano_state.js",
		"nano/css/icons.css", "nano/css/shared.css", "nano/css/layout_default.css",
		"nano/images/uiBackground-NTengi.png", "nano/images/uiBackground-NTmed.png", "nano/images/uiBackground-NTsci.png",
		"nano/templates/geoscanner.tmpl", "nano/templates/rdservercontrol.tmpl"
	)
	for(var/path in paths)
		var/filename = copytext(path, findlasttext(path, "/") + 1)
		var/datum/asset_cache_item/item = SSassets.cache[filename]
		if(!item?.resource || item.hash != md5(fcopy_rsc(path)))
			fail("NanoUI resource [filename] does not use Sierra's version of [path].")
		if(!item?.legacy || !item.keep_local_name)
			fail("NanoUI resource [filename] lost its fixed browser filename or CDN fallback.")

/datum/unit_test/tgui_assets/proc/check_modular_templates(datum/asset/simple/templates)
	for(var/filename in flist("nano/templates/mods/"))
		if(copytext(filename, -1) == "/")
			continue
		var/datum/asset_cache_item/item = templates.assets["mods-[filename]"]
		if(!item?.resource || item.hash != md5(fcopy_rsc("nano/templates/mods/[filename]")))
			fail("Modular NanoUI template [filename] is missing or has incorrect content.")
		if(!item?.legacy || !item.keep_local_name)
			fail("Modular NanoUI template [filename] lost its mods- browser filename or CDN fallback.")

/datum/unit_test/tgui_assets/proc/check_early_assets_and_icon_ref_map()
	var/datum/asset/json/icon_ref_map/ref_map = GLOB.asset_datums[/datum/asset/json/icon_ref_map]
	if(!istype(ref_map) || !ref_map.early)
		fail("SSearly_assets did not initialize /datum/asset/json/icon_ref_map.")
		return
	var/datum/asset_cache_item/cache_item = SSassets.cache["icon_ref_map.json"]
	if(!istype(cache_item) || !cache_item.resource || !cache_item.hash)
		fail("icon_ref_map.json was not registered in SSassets.cache.")
	if(!("hash" in cache_item.VV_static()) || cache_item.may_not_edit_var(cache_item, "hash", TRUE) != 3)
		fail("asset_cache_item did not mark its fields as VV_static().")
	var/list/mappings = ref_map.get_url_mappings()
	if(!mappings["icon_ref_map.json"])
		fail("icon_ref_map did not produce URL mappings.")
	var/list/ref_data = ref_map.generate()
	var/ash_ref = ref_data["icons/obj/ash.dmi"]
	if(!ash_ref || "[locate(ash_ref)]" != "icons/obj/ash.dmi" || ash_ref != TGUI_REF('icons/obj/ash.dmi') || length(ref_data) < 100)
		fail("icon_ref_map did not resolve icons/obj/ash.dmi cleanly (got '[ash_ref]', count=[length(ref_data)]).")

/datum/unit_test/tgui_assets/proc/check_icon_and_rustg_helpers()
	var/list/metadata = icon_metadata('icons/obj/ash.dmi')
	if(!islist(metadata) || metadata["width"] != 32 || metadata["height"] != 32)
		fail("icon_metadata() failed on icons/obj/ash.dmi.")
	var/list/states = icon_states_fast('icons/obj/ash.dmi')
	if(!islist(states) || !("ash" in states))
		fail("icon_states_fast() failed on icons/obj/ash.dmi.")
	if(!icon_exists('icons/obj/ash.dmi', "ash") || icon_exists('icons/obj/ash.dmi', "__nonexistent_state__"))
		fail("Cached icon_exists() returned an incorrect result.")
	var/list/dims = get_icon_dimensions('icons/obj/ash.dmi')
	var/list/pure_dims = get_icon_dimensions_pure('icons/obj/ash.dmi')
	if(dims["width"] != 32 || dims["height"] != 32 || pure_dims["width"] != 32 || pure_dims["height"] != 32)
		fail("get_icon_dimensions() helpers returned unexpected size for ash.dmi.")
	var/icon/runtime_ash = icon('icons/obj/ash.dmi')
	if(!icon_exists(runtime_ash, "ash") || icon_exists(runtime_ash, "__nonexistent_state__"))
		fail("icon_exists() failed on a runtime /icon object.")
	if(get_icon_dmi_path('icons/obj/ash.dmi') != "icons/obj/ash.dmi" || !is_valid_dmi_file("icons/obj/ash.dmi") || is_valid_dmi_file("invalid.png"))
		fail("get_icon_dmi_path() or is_valid_dmi_file() failed.")
	if(sanitize_css_class_name("a b-c_1!") != "abc1")
		fail("sanitize_css_class_name() did not strip non-alphanumerics.")
	if(md5asfile('icons/obj/ash.dmi') != rustg_hash_file(RUSTG_HASH_MD5, "icons/obj/ash.dmi"))
		fail("md5asfile() did not match rustg_hash_file(MD5).")
	if(rustg_decode_base64(rustg_encode_base64("SierraBay12")) != "SierraBay12")
		fail("rustg base64 round-trip failed.")
	if(rustg_decode_base32(rustg_encode_base32("Sierra", TRUE), TRUE) != "Sierra")
		fail("rustg base32 round-trip failed.")
	var/headless_path
	headless_path = "tmp/tgui-headless-test.dmi"
	fdel(headless_path)
	var/list/headless_sprites = list(
		"ash" = list(
			"icon_file" = "icons/obj/ash.dmi",
			"icon_state" = "ash",
			"dir" = SOUTH,
			"frame" = 1,
			"transform" = list(),
		)
	)
	var/list/headless_result = rustg_iconforge_generate_headless(headless_path, json_encode(headless_sprites), TRUE)
	if(!islist(headless_result) || headless_result["error"] || headless_result["width"] != 32 || !fexists(headless_path))
		fail("rustg_iconforge_generate_headless() failed: [headless_result?["error"] || "invalid response"].")
	fdel(headless_path)

/datum/unit_test/tgui_assets/proc/check_all_spritesheets()
	var/list/sheet_types = typesof(/datum/asset/spritesheet) + typesof(/datum/asset/spritesheet_batched)
	for(var/datum/asset/asset_type as anything in sheet_types)
		if(asset_type == initial(asset_type._abstract) || is_abstract(asset_type))
			continue
		if(asset_type == /datum/asset/spritesheet/tgui_test || asset_type == /datum/asset/spritesheet_batched/tgui_test)
			continue
		var/datum/asset/spritesheet/sheet = get_asset_datum(asset_type)
		if(!istype(sheet) || !length(sheet.get_url_mappings()))
			fail("Spritesheet [asset_type] failed to initialize or produce URL mappings.")
