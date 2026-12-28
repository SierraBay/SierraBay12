/// Dedicated TGUI preview map controller decoupled from skin.dmf preferences_window.
#define TGUI_PREVIEW_PLANE 50

/client/var/list/tgui_char_render_holders
/client/var/tgui_preview_active_map = ""

/client/proc/clear_tgui_character_previews()
	if(islist(tgui_char_render_holders))
		for(var/index in tgui_char_render_holders)
			var/obj/screen/screen_obj = tgui_char_render_holders[index]
			screen -= screen_obj
			qdel(screen_obj)
	tgui_char_render_holders = null
	tgui_preview_active_map = ""

/client/proc/show_tgui_character_previews(mutable_appearance/MA, map_name, is_tall = FALSE, floor_state = "steel", force_rebind = FALSE)
	if(!map_name || !MA)
		return
	var/map_key = "[map_name]|[is_tall ? "tall" : "compact"]"
	if(force_rebind || tgui_preview_active_map != map_key)
		clear_tgui_character_previews()
		tgui_preview_active_map = map_key

	if(!LAZYACCESS(tgui_char_render_holders, "pm"))
		var/obj/screen/plane_master = new /obj/screen()
		plane_master.name = "TGUI Preview PM"
		plane_master.appearance_flags = PLANE_MASTER | NO_CLIENT_COLOR
		plane_master.plane = TGUI_PREVIEW_PLANE
		plane_master.blend_mode = BLEND_OVERLAY
		plane_master.mouse_opacity = MOUSE_OPACITY_UNCLICKABLE
		plane_master.screen_loc = "[map_name]:1,1"
		LAZYSET(tgui_char_render_holders, "pm", plane_master)
		screen += plane_master

	if(!LAZYACCESS(tgui_char_render_holders, "bounds"))
		var/obj/screen/bounds = new /obj/screen()
		bounds.name = "TGUI Preview Bounds"
		bounds.icon = 'icons/mob/screen1.dmi'
		bounds.icon_state = "blank"
		bounds.plane = TGUI_PREVIEW_PLANE
		bounds.mouse_opacity = MOUSE_OPACITY_UNCLICKABLE
		bounds.screen_loc = "[map_name]:1,1 to 1,[is_tall ? 8 : 4]"
		LAZYSET(tgui_char_render_holders, "bounds", bounds)
		screen += bounds

	var/pos = 0
	for(var/direction in GLOB.cardinal)
		var/obj/screen/holder = LAZYACCESS(tgui_char_render_holders, "[direction]")
		if(!holder)
			holder = new /obj/screen()
			LAZYSET(tgui_char_render_holders, "[direction]", holder)
			screen |= holder
		holder.appearance = MA
		holder.plane = TGUI_PREVIEW_PLANE
		holder.transform = null
		var/list/fixed_overlays = list()
		for(var/overlay in holder.overlays)
			var/mutable_appearance/copy = new(overlay)
			if(flatten_appearance_planes(copy))
				fixed_overlays += copy
		holder.SetOverlays(fixed_overlays)
		holder.ImmediateOverlayUpdate()
		var/list/fixed_underlays = list()
		for(var/underlay in holder.underlays)
			var/mutable_appearance/copy = new(underlay)
			if(flatten_appearance_planes(copy))
				fixed_underlays += copy
		holder.underlays = fixed_underlays
		holder.set_dir(direction)
		var/mutable_appearance/floor = new /mutable_appearance()
		floor.icon = 'icons/turf/floors.dmi'
		floor.icon_state = floor_state
		floor.plane = FLOAT_PLANE
		holder.underlays += floor
		var/tile_y = is_tall ? (1 + pos * 2) : (1 + pos)
		holder.screen_loc = "[map_name]:1,[tile_y]"
		pos++

/datum/preferences/proc/tgui_ensure_preview_map()
	if(tgui_preview_map_name)
		return tgui_preview_map_name
	var/ref_id = replacetext(replacetext("\ref[src]", "\[", ""), "\]", "")
	tgui_preview_map_name = "tgui_char_preview_[ref_id]_map"
	return tgui_preview_map_name

/datum/preferences/proc/tgui_update_preview_map(force_rebind = FALSE)
	if(!client || !tgui_preview_map_name)
		return
	var/mob/living/carbon/human/dummy/mannequin/mannequin = get_mannequin(client_ckey)
	if(!istype(mannequin))
		return
	mannequin.delete_inventory(TRUE)
	dress_preview_mob(mannequin)
	mannequin.ImmediateOverlayUpdate()
	var/is_tall = (mannequin.icon_height > 32) || (mannequin.mob_size == MOB_LARGE)
	var/bg_color = get_preview_bgcolor()
	tgui_preview_is_tall = is_tall
	tgui_preview_bg_color = bg_color
	client.show_tgui_character_previews(new /mutable_appearance(mannequin), tgui_preview_map_name, is_tall, get_preview_floor_state(), force_rebind)
	winset(client, tgui_preview_map_name, "zoom=0;zoom-mode=normal;letterbox=true;background-color=[bg_color]")

#undef TGUI_PREVIEW_PLANE
