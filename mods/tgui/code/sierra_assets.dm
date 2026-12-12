/// Compatibility entry points delegate to the single donor cache and transport.
/proc/register_asset(asset_name, asset)
	return SSassets.transport.register_asset(asset_name, asset, legacy = TRUE, keep_local_name = TRUE)

/proc/send_asset(client/client, asset_name, verify = TRUE, check_cache = TRUE)
	if(!check_cache)
		if(ismob(client))
			var/mob/user = client
			client = user.client
		if(isclient(client))
			var/datum/asset_cache_item/item = SSassets.cache[asset_name]
			if(item)
				var/local_name = SSassets.transport.get_local_asset_name(item)
				client.sent_assets -= local_name
	return send_asset_list(client, list(asset_name), verify)

/proc/send_asset_list(client/client, list/asset_list, verify = TRUE)
	if(ismob(client))
		var/mob/user = client
		client = user.client
	if(!isclient(client))
		return FALSE
	. = SSassets.transport.send_assets(client, asset_list)
	if(. && verify)
		. = client.browse_queue_flush()

/proc/getFilesSlow(client/client, list/files, register_asset = TRUE)
	if(register_asset)
		for(var/name in files)
			register_asset(name, files[name])
	SSassets.transport.send_assets_slow(client, files)

/// Preserve the existing chat's fixed JS/CSS filenames through the donor transport.
/datum/asset/simple/jquery
	legacy = TRUE
	keep_local_name = TRUE
	assets = list("jquery.min.js" = 'code/modules/goonchat/browserassets/js/jquery.min.js')

/datum/asset/simple/goonchat
	legacy = TRUE
	keep_local_name = TRUE
	assets = list(
		"json2.min.js" = 'code/modules/goonchat/browserassets/js/json2.min.js',
		"browserOutput.js" = 'code/modules/goonchat/browserassets/js/browserOutput.js',
		"browserOutput.css" = 'code/modules/goonchat/browserassets/css/browserOutput.css',
		"browserOutput_white.css" = 'code/modules/goonchat/browserassets/css/browserOutput_white.css'
	)

/datum/asset/group/goonchat
	children = list(/datum/asset/simple/jquery, /datum/asset/simple/goonchat, /datum/asset/simple/namespaced/fontawesome)

/datum/asset/simple/fontawesome
	parent_type = /datum/asset/simple/namespaced/fontawesome
	_abstract = /datum/asset/simple/fontawesome

/datum/asset/nanoui
	parent_type = /datum/asset/group
	children = list(/datum/asset/simple/nanoui_common)

/datum/asset/nanoui/proc/build_batch(uncommon)
	var/datum/asset/simple/common = get_asset_datum(/datum/asset/simple/nanoui_common)
	var/list/batch = common.assets.Copy()
	if(uncommon)
		var/list/extra = islist(uncommon) ? uncommon : list(uncommon)
		for(var/asset_name in extra)
			if(istext(asset_name) && length(asset_name) && !(asset_name in batch))
				batch += asset_name
	return batch

/datum/asset/nanoui/send(client, uncommon)
	// Preserve the legacy entry point for manual asset refreshes.
	var/queued = SSassets.transport.send_assets(client, build_batch(uncommon))
	if(!queued)
		return FALSE
	var/client/target_client = client
	if(ismob(client))
		var/mob/user = client
		target_client = user.client
	return target_client?.browse_queue_flush()

/// Map-only mappings avoid loading NanoUI's libraries into native TGUI pages.
/datum/asset/simple/nanomaps
	keep_local_name = TRUE

/datum/asset/simple/nanomaps/register()
	for(var/z in GLOB.using_map.map_levels)
		var/filename = map_image_file_name(z)
		var/file_path = "[MAP_IMAGE_PATH][filename]"
		if(fexists(file_path))
			assets[filename] = fcopy_rsc(file_path)
	return ..()

/// Shared catalogue of R&D sheets. Unlisted appearances use the PNG data URI fallback.
/datum/asset/simple/sierra_designs
	var/list/datum/asset/spritesheet_batched/sierra_designs/sheets = list()
	var/list/sprite_ids = list()
	var/list/fallback_icons = list()
	var/sheets_ready = FALSE
	var/catalogue_ready = FALSE

/datum/asset/simple/sierra_designs/register()
	if(SSresearch.research_initialized)
		build_catalogue()

/datum/asset/simple/sierra_designs/proc/build_catalogue()
	if(catalogue_ready)
		return
	catalogue_ready = TRUE
	var/version = rustg_get_version()
	var/major_version = text2num(copytext(version, 1, findtext(version, ".")))
	if(major_version < 7)
		log_asset("R&D design sheets require rust-g 7 or newer ([version] loaded). Using inline design icons.")
		return
	var/list/inputs = list()
	var/list/seen_states = list()
	var/list/seen_sprites = list()
	for(var/datum/design/design as anything in SSresearch.all_designs)
		var/atom/item = design.build_path
		var/icon_file = initial(item.icon)
		var/icon_state = get_design_icon_state(item)
		if(!icon_file)
			continue
		if(!seen_states[icon_file])
			seen_states[icon_file] = get_sheet_states(icon_file)
		var/list/states = seen_states[icon_file]
		if(!(icon_state in states))
			continue
		var/sprite_id = "design-[md5(json_encode(list("[icon_file]", icon_state, SOUTH, 1)))]"
		sprite_ids[item] = sprite_id
		if(seen_sprites[sprite_id])
			continue
		seen_sprites[sprite_id] = TRUE
		inputs[sprite_id] = uni_icon(icon_file, icon_state, SOUTH, 1)
		if(length(inputs) >= 32)
			add_sheet(inputs)
			inputs = list()
	if(length(inputs))
		add_sheet(inputs)

/datum/asset/simple/sierra_designs/proc/get_sheet_states(icon_file)
	if(!text_ends_with(lowertext("[icon_file]"), ".dmi") || !fexists("[icon_file]"))
		return list()
	var/list/states = icon_states(icon_file)
	if(!length(states))
		return list()
	var/icon/first_sprite = icon(icon_file, states[1], SOUTH, 1)
	if(!first_sprite || first_sprite.Width() > 64 || first_sprite.Height() > 64)
		return list()
	return states

/datum/asset/simple/sierra_designs/proc/add_sheet(list/inputs)
	var/datum/asset/spritesheet_batched/sierra_designs/sheet = new("sierradesigns[length(sheets) + 1]", inputs)
	sheets += sheet

/datum/asset/simple/sierra_designs/ensure_ready()
	if(sheets_ready)
		return src
	if(!catalogue_ready && SSresearch.research_initialized)
		build_catalogue()
	for(var/datum/asset/spritesheet_batched/sierra_designs/sheet as anything in sheets)
		sheet.realize_spritesheets(yield = TRUE)
		if(!sheet.fully_generated)
			continue
		var/css_name = "spritesheet_[sheet.name].css"
		assets[css_name] = SSassets.cache[css_name]
		for(var/size_id in sheet.sizes)
			var/png_name = "[sheet.name]_[size_id].png"
			assets[png_name] = SSassets.cache[png_name]
	sheets_ready = catalogue_ready
	return src

/datum/asset/simple/sierra_designs/proc/get_design_icon(atom/item)
	if(!item)
		return null
	if(!catalogue_ready && SSresearch.research_initialized)
		build_catalogue()
	var/sprite_id = sprite_ids[item]
	if(sprite_id)
		return sprite_id
	if(item in fallback_icons)
		return fallback_icons[item]
	var/icon_file = initial(item.icon)
	var/icon_state = get_design_icon_state(item)
	var/icon/appearance = icon_file ? icon(icon_file, icon_state, SOUTH, 1) : null
	var/encoded = appearance?.Width() ? icon2base64(appearance) : null
	fallback_icons[item] = encoded ? "data:image/png;base64,[encoded]" : null
	return fallback_icons[item]

/datum/asset/simple/sierra_designs/proc/get_design_icon_state(atom/item)
	if(ispath(item, /obj/item/reagent_containers/food/drinks/glass2))
		var/obj/item/reagent_containers/food/drinks/glass2/glass = item
		return initial(glass.base_icon) || ""
	return initial(item.icon_state) || ""

#define SIERRA_SPR_SIZE "size_id"
#define SIERRA_SPR_IDX "position"

/// Fixed local URLs let both NanoUI browser engines resolve the same sheet on either transport.
/datum/asset/spritesheet_batched/sierra_designs
	_abstract = /datum/asset/spritesheet_batched/sierra_designs
	legacy = TRUE
	ignore_dir_errors = TRUE

/datum/asset/spritesheet_batched/sierra_designs/New(sheet_name, list/inputs)
	SHOULD_CALL_PARENT(FALSE)
	name = sheet_name
	for(var/sprite_id in inputs)
		insert_icon(sprite_id, inputs[sprite_id])
	register()

/datum/asset/spritesheet_batched/sierra_designs/create_spritesheets()
	return

/datum/asset/spritesheet_batched/sierra_designs/get_background_url(asset)
	return asset

/datum/asset/spritesheet_batched/sierra_designs/generate_css()
	var/list/counts = list()
	for(var/sprite_id in sprites)
		var/list/sprite = sprites[sprite_id]
		var/size_id = sprite[SIERRA_SPR_SIZE]
		counts[size_id] = max(counts[size_id], sprite[SIERRA_SPR_IDX] + 1)

	var/list/rules = list()
	for(var/display_size in list(20, 24, 36))
		for(var/sprite_id in sprites)
			var/list/sprite = sprites[sprite_id]
			var/size_id = sprite[SIERRA_SPR_SIZE]
			var/sheet_width = counts[size_id] * display_size
			var/x = sprite[SIERRA_SPR_IDX] * display_size
			rules += ".design-size-[display_size].[sprite_id]{display:inline-block;width:[display_size]px;height:[display_size]px;background:url('[name]_[size_id].png') -[x]px 0 no-repeat;background-size:[sheet_width]px [display_size]px;}"
	return rules.Join("\n")

#undef SIERRA_SPR_SIZE
#undef SIERRA_SPR_IDX
