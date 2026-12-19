#define CAMERA_DEFAULT_MAP_SIZE 15
#define CAMERA_NOISE_ALPHA 160

/// Background layer for TGUI camera map views; doubles as auto-scaling bounding box.
/obj/screen/camera_background
	name = "background"
	icon = 'icons/mob/screen1.dmi'
	icon_state = "blank"
	plane = DEFAULT_PLANE
	layer = AREA_LAYER
	mouse_opacity = MOUSE_OPACITY_UNCLICKABLE
	var/assigned_map

/obj/screen/camera_background/proc/fill_rect(x1, y1, x2, y2)
	if(assigned_map)
		screen_loc = "[assigned_map]:[x1],[y1] to [x2],[y2]"
	else
		screen_loc = "[x1],[y1] to [x2],[y2]"

/// Screen container for rendering live camera turfs inside a TGUI ByondUi map control.
/obj/screen/map_view/camera
	name = "screen"
	icon = null
	icon_state = null
	plane = DEFAULT_PLANE
	layer = TURF_LAYER
	mouse_opacity = MOUSE_OPACITY_UNCLICKABLE
	var/assigned_map
	var/obj/screen/camera_background/cam_background
	var/obj/screen/cam_scanlines
	var/obj/screen/cam_noise
	var/obj/screen/cam_fishbed
	var/list/obj/screen/cam_plane_masters = list()
	var/list/client/viewers = list()

/obj/screen/map_view/camera/Destroy()
	for(var/client/viewer as anything in viewers.Copy())
		hide_from_client(viewer)
	viewers.Cut()
	vis_contents.Cut()
	QDEL_NULL(cam_background)
	QDEL_NULL(cam_scanlines)
	QDEL_NULL(cam_noise)
	QDEL_NULL(cam_fishbed)
	if(islist(cam_plane_masters))
		QDEL_NULL_LIST(cam_plane_masters)
	else
		QDEL_NULL(cam_plane_masters)
	return ..()

/obj/screen/map_view/camera/proc/generate_view(map_key)
	assigned_map = map_key
	screen_loc = "[assigned_map]:1,1"
	QDEL_NULL(cam_background)
	cam_background = new
	cam_background.assigned_map = assigned_map
	create_camera_overlays()
	create_plane_masters()

/obj/screen/map_view/camera/proc/create_camera_overlays()
	QDEL_NULL(cam_scanlines)
	QDEL_NULL(cam_noise)
	QDEL_NULL(cam_fishbed)

	cam_scanlines = new
	cam_scanlines.icon = 'icons/effects/static.dmi'
	cam_scanlines.icon_state = "scanlines"
	cam_scanlines.alpha = 50
	cam_scanlines.plane = FULLSCREEN_PLANE
	cam_scanlines.layer = FULLSCREEN_LAYER
	cam_scanlines.mouse_opacity = MOUSE_OPACITY_UNCLICKABLE

	cam_noise = new
	cam_noise.icon = 'icons/effects/static.dmi'
	cam_noise.icon_state = "1 light"
	cam_noise.alpha = CAMERA_NOISE_ALPHA
	cam_noise.plane = FULLSCREEN_PLANE
	cam_noise.layer = DAMAGE_LAYER
	cam_noise.mouse_opacity = MOUSE_OPACITY_UNCLICKABLE

	cam_fishbed = new
	cam_fishbed.icon = 'icons/mob/screen_full.dmi'
	cam_fishbed.icon_state = "fishbed"
	cam_fishbed.plane = FULLSCREEN_PLANE
	cam_fishbed.layer = CRIT_LAYER
	cam_fishbed.mouse_opacity = MOUSE_OPACITY_UNCLICKABLE

	update_camera_overlays(CAMERA_DEFAULT_MAP_SIZE, CAMERA_DEFAULT_MAP_SIZE, show_noise = FALSE)

/obj/screen/map_view/camera/proc/update_camera_overlays(size_x, size_y, show_noise = TRUE)
	var/rect_loc = "[assigned_map]:1,1 to [size_x],[size_y]"
	if(cam_scanlines)
		cam_scanlines.screen_loc = rect_loc
	if(cam_noise)
		cam_noise.screen_loc = rect_loc
		cam_noise.alpha = show_noise ? CAMERA_NOISE_ALPHA : 0
	if(cam_fishbed)
		cam_fishbed.icon = get_scaled_fishbed_icon(size_x, size_y)
		cam_fishbed.icon_state = null
		cam_fishbed.screen_loc = "[assigned_map]:1,1"
		cam_fishbed.pixel_x = 0
		cam_fishbed.pixel_y = 0
		cam_fishbed.transform = null

/obj/screen/map_view/camera/proc/get_scaled_fishbed_icon(size_x, size_y)
	var/static/list/fishbed_icon_cache = list()
	var/cache_key = "[size_x]x[size_y]"
	var/icon/cached = fishbed_icon_cache[cache_key]
	if(cached)
		return cached
	var/icon/scaled = new('icons/mob/screen_full.dmi', "fishbed")
	scaled.Scale(max(1, size_x) * world.icon_size, max(1, size_y) * world.icon_size)
	fishbed_icon_cache[cache_key] = scaled
	return scaled

/obj/screen/map_view/camera/proc/create_plane_masters()
	if(islist(cam_plane_masters))
		QDEL_NULL_LIST(cam_plane_masters)
	else
		QDEL_NULL(cam_plane_masters)
	cam_plane_masters = list()
	var/list/standard_planes = list(
		DUST_PLANE,
		DEFAULT_PLANE,
		GAME_PLANE_FOV_HIDDEN,
		GAME_PLANE_ABOVE_FOV,
		OBSERVER_PLANE,
		EFFECTS_ABOVE_LIGHTING_PLANE,
		FULLSCREEN_PLANE,
	)
	for(var/i in 0 to OPENTURF_MAX_DEPTH)
		standard_planes += (OPENTURF_MAX_PLANE - i)
	// Replace skybox parallax in camera views with a dark space tint so white space turfs render dark.
	var/obj/screen/space_pm = build_plane_master(SPACE_PLANE)
	space_pm.color = "#080a14"
	cam_plane_masters += space_pm
	for(var/target_plane in standard_planes)
		cam_plane_masters += build_plane_master(target_plane)
	cam_plane_masters += build_plane_master(HEAT_EFFECT_PLANE, offscreen_target = "*[assigned_map]_heat")
	cam_plane_masters += build_plane_master(WARP_EFFECT_PLANE, offscreen_target = "*[assigned_map]_warp")
	var/obj/screen/emissive_pm = build_plane_master(EMISSIVE_PLANE, offscreen_target = "*[assigned_map]_emissive")
	emissive_pm.color = GLOB.em_mask_matrix
	cam_plane_masters += emissive_pm
	var/obj/screen/lighting_pm = build_plane_master(LIGHTING_PLANE, blend_mode = BLEND_MULTIPLY)
	lighting_pm.filters += filter(type = "alpha", render_source = "*[assigned_map]_emissive", flags = MASK_INVERSE)
	cam_plane_masters += lighting_pm
#ifdef MODPACK_BLOOM_LIGHT
	add_bloom_plane_masters()
#endif

#ifdef MODPACK_BLOOM_LIGHT
/obj/screen/map_view/camera/proc/add_bloom_plane_masters()
	var/obj/screen/exposure_pm = build_plane_master(LIGHTING_EXPOSURE_PLANE, blend_mode = BLEND_ADD)
	exposure_pm.appearance_flags |= PIXEL_SCALE
	cam_plane_masters += exposure_pm
	cam_plane_masters += build_plane_master(LIGHTING_LAMPS_PLANE, blend_mode = BLEND_ADD)
	cam_plane_masters += build_plane_master(LIGHTING_LAMPS_GLARE, blend_mode = BLEND_OVERLAY)
	configure_bloom_masters(null)

/obj/screen/map_view/camera/proc/configure_bloom_masters(mob/viewer)
	for(var/obj/screen/pm as anything in cam_plane_masters)
		switch(pm.plane)
			if(LIGHTING_EXPOSURE_PLANE)
				configure_exposure_master(pm, viewer)
			if(LIGHTING_LAMPS_PLANE)
				configure_lamps_master(pm, viewer)
			if(LIGHTING_LAMPS_GLARE)
				configure_glare_master(pm, viewer)

/obj/screen/map_view/camera/proc/configure_exposure_master(obj/screen/pm, mob/viewer)
	pm.filters = list()
	var/alpha = 255
	var/has_exposure = TRUE
	if(istype(viewer))
		switch(viewer.get_preference_value(/datum/client_preference/exposurelevel))
			if(GLOB.PREF_OFF)
				alpha = 0
				has_exposure = FALSE
			if(GLOB.PREF_LOW)
				alpha *= 0.33
			if(GLOB.PREF_MED)
				alpha *= 0.66
	pm.filters += filter(type = "color", color = rgb(255, 255, 255, alpha))
	if(has_exposure)
		pm.filters += filter(type = "blur", size = 20)

/obj/screen/map_view/camera/proc/configure_lamps_master(obj/screen/pm, mob/viewer)
	pm.filters = list()
	var/bloomsize = 3
	var/bloomoffset = 2
	var/has_bloom = TRUE
	if(istype(viewer))
		switch(viewer.get_preference_value(/datum/client_preference/bloomlevel))
			if(GLOB.PREF_OFF)
				has_bloom = FALSE
			if(GLOB.PREF_LOW)
				bloomsize = 2
				bloomoffset = 1
			if(GLOB.PREF_MED)
				bloomsize = 3
				bloomoffset = 2
			if(GLOB.PREF_HIGH)
				bloomsize = 5
				bloomoffset = 3
	if(has_bloom)
		pm.filters += filter(type = "bloom", threshold = "#aaaaaa", size = bloomsize, offset = bloomoffset, alpha = 100)

/obj/screen/map_view/camera/proc/configure_glare_master(obj/screen/pm, mob/viewer)
	pm.filters = list()
	var/has_glare = TRUE
	if(istype(viewer) && viewer.get_preference_value(/datum/client_preference/glare) == GLOB.PREF_NO)
		pm.filters += filter(type = "color", color = "#00000000")
		has_glare = FALSE
	if(has_glare)
		pm.filters += filter(type = "radial_blur", size = 0.03)
#endif

/obj/screen/map_view/camera/proc/build_plane_master(target_plane, blend_mode = BLEND_OVERLAY, offscreen_target)
	var/obj/screen/pm = new
	pm.name = "Camera PM [target_plane]"
	pm.appearance_flags = PLANE_MASTER | NO_CLIENT_COLOR
	pm.plane = target_plane
	pm.blend_mode = blend_mode
	pm.mouse_opacity = MOUSE_OPACITY_UNCLICKABLE
	pm.screen_loc = "[assigned_map]:1,1"
	if(offscreen_target)
		pm.render_target = offscreen_target
	return pm

/obj/screen/map_view/camera/proc/display_to(mob/show_to)
	var/client/viewer = show_to?.client
	if(!viewer)
		return
#ifdef MODPACK_BLOOM_LIGHT
	configure_bloom_masters(show_to)
#endif
	viewers |= viewer
	if(cam_background)
		viewer.screen |= cam_background
	for(var/obj/screen/pm as anything in cam_plane_masters)
		viewer.screen |= pm
	if(cam_scanlines)
		viewer.screen |= cam_scanlines
	if(cam_noise)
		viewer.screen |= cam_noise
	if(cam_fishbed)
		viewer.screen |= cam_fishbed
	viewer.screen |= src

/obj/screen/map_view/camera/proc/hide_from(mob/hide_from)
	var/client/viewer = hide_from?.client
	if(viewer)
		hide_from_client(viewer)

/obj/screen/map_view/camera/proc/hide_from_client(client/viewer)
	if(!viewer)
		return
	viewers -= viewer
	viewer.screen -= src
	if(cam_background)
		viewer.screen -= cam_background
	if(cam_scanlines)
		viewer.screen -= cam_scanlines
	if(cam_noise)
		viewer.screen -= cam_noise
	if(cam_fishbed)
		viewer.screen -= cam_fishbed
	for(var/obj/screen/pm as anything in cam_plane_masters)
		viewer.screen -= pm

/obj/screen/map_view/camera/proc/show_camera(list/visible_turfs, offset_x = 0, offset_y = 0)
	vis_contents = visible_turfs
	pixel_x = offset_x * world.icon_size
	pixel_y = offset_y * world.icon_size
	if(cam_background)
		cam_background.icon = 'icons/mob/screen1.dmi'
		cam_background.icon_state = "blank"
		cam_background.fill_rect(1, 1, CAMERA_DEFAULT_MAP_SIZE, CAMERA_DEFAULT_MAP_SIZE)
	update_camera_overlays(CAMERA_DEFAULT_MAP_SIZE, CAMERA_DEFAULT_MAP_SIZE, show_noise = TRUE)

/obj/screen/map_view/camera/proc/show_camera_static()
	vis_contents.Cut()
	pixel_x = 0
	pixel_y = 0
	if(cam_background)
		cam_background.icon = 'icons/misc/static.dmi'
		cam_background.icon_state = ""
		cam_background.fill_rect(1, 1, CAMERA_DEFAULT_MAP_SIZE, CAMERA_DEFAULT_MAP_SIZE)
	update_camera_overlays(CAMERA_DEFAULT_MAP_SIZE, CAMERA_DEFAULT_MAP_SIZE, show_noise = FALSE)

#undef CAMERA_DEFAULT_MAP_SIZE
#undef CAMERA_NOISE_ALPHA
