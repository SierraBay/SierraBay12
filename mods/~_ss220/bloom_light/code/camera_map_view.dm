/obj/screen/map_view/camera/add_bloom_plane_masters()
	var/obj/screen/exposure_pm = build_plane_master(LIGHTING_EXPOSURE_PLANE, blend_mode = BLEND_ADD)
	exposure_pm.appearance_flags |= PIXEL_SCALE
	cam_plane_masters += exposure_pm
	cam_plane_masters += build_plane_master(LIGHTING_LAMPS_PLANE, blend_mode = BLEND_ADD)
	cam_plane_masters += build_plane_master(LIGHTING_LAMPS_GLARE, blend_mode = BLEND_OVERLAY)
	configure_bloom_masters(null)

/obj/screen/map_view/camera/configure_bloom_masters(mob/viewer)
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
