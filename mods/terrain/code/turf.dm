/turf/simulated/terrain
	name = "terrain"
	icon = 'mods/terrain/icons/turf.dmi'
	icon_state = "terrain2"
	var/pseudo_z = 2
	var/shadow_height_diff = 2
	var/shadow_light_diff = 1
	var/shadow_light_alpha = 100
	var/shadow_icon = 'mods/terrain/icons/terrain_shadow.dmi'
	var/shadow_state = "shadow"
	var/shadow_edge_mask = 0
	var/shadow_corner_mask = 0
	var/shadow_light_edge_mask = 0
	var/shadow_light_corner_mask = 0
	var/global/list/terrain_shadow_cache = list()

/turf/simulated/terrain/Initialize()
	. = ..()
	icon_state = "terrain[pseudo_z]"

/turf/simulated/terrain/Enter(mob/living/O, turf/simulated/terrain/oldloc)
	if(!istype(oldloc))
		return ..()
	if(!oldloc.pseudo_z || !pseudo_z || pseudo_z == oldloc.pseudo_z)
		return ..()
	if(oldloc.pseudo_z == pseudo_z - 1 || oldloc.pseudo_z == pseudo_z + 1 || O.jumping)
		return ..()

	if(oldloc.pseudo_z - 2 >= pseudo_z)
		if(!O.jumping)
			O.handle_fall_effect(src)
		return ..()
	else
		return 0

/turf/simulated/terrain/proc/get_terrain_shadow(kind, mask, light = FALSE)
	var/key = "[shadow_icon]-[shadow_state]-[kind]-[mask]-[light ? shadow_light_alpha : 0]"
	if(!terrain_shadow_cache[key])
		var/image/I = image(shadow_icon, null, "[shadow_state]_[kind]_[mask]")
		I.layer = TURF_LAYER + (light ? 0.05 : 0.1)
		if(light)
			I.alpha = shadow_light_alpha
		terrain_shadow_cache[key] = I
	return terrain_shadow_cache[key]

/turf/simulated/terrain/proc/get_shadow_level(turf/T)
	var/turf/simulated/terrain/neighbor = T
	if(!istype(neighbor))
		return 0
	var/diff = neighbor.pseudo_z - pseudo_z
	if(diff >= shadow_height_diff)
		return 2
	if(diff >= shadow_light_diff)
		return 1
	return 0

/turf/simulated/terrain/proc/update_shadows()
	if(shadow_edge_mask)
		AddOverlays(get_terrain_shadow("edge", shadow_edge_mask))
	if(shadow_corner_mask)
		AddOverlays(get_terrain_shadow("corner", shadow_corner_mask))
	if(shadow_light_edge_mask)
		AddOverlays(get_terrain_shadow("edge", shadow_light_edge_mask, TRUE))
	if(shadow_light_corner_mask)
		AddOverlays(get_terrain_shadow("corner", shadow_light_corner_mask, TRUE))

	var/edge = 0
	var/light_edge = 0
	for(var/d in GLOB.cardinal)
		var/level = get_shadow_level(get_step(src, d))
		if(level == 2)
			edge |= d
		else if(level == 1)
			light_edge |= d

	var/corner = 0
	var/light_corner = 0
	var/static/list/diagonals = list(NORTHEAST, SOUTHEAST, SOUTHWEST, NORTHWEST)
	var/static/list/diagonal_sides = list(NORTH | EAST, SOUTH | EAST, SOUTH | WEST, NORTH | WEST)
	var/static/list/diagonal_bits = list(NORTH, SOUTH, EAST, WEST)
	for(var/i = 1 to length(diagonals))
		var/level = get_shadow_level(get_step(src, diagonals[i]))
		if(level == 2 && !(edge & diagonal_sides[i]))
			corner |= diagonal_bits[i]
		else if(level == 1 && !((edge | light_edge) & diagonal_sides[i]))
			light_corner |= diagonal_bits[i]

	shadow_edge_mask = edge
	shadow_corner_mask = corner
	shadow_light_edge_mask = light_edge
	shadow_light_corner_mask = light_corner
	if(light_edge)
		AddOverlays(get_terrain_shadow("edge", light_edge, TRUE))
	if(light_corner)
		AddOverlays(get_terrain_shadow("corner", light_corner, TRUE))
	if(edge)
		AddOverlays(get_terrain_shadow("edge", edge))
	if(corner)
		AddOverlays(get_terrain_shadow("corner", corner))

/turf/simulated/terrain/proc/update_shadows_around()
	update_shadows()
	for(var/d in GLOB.alldirs)
		var/turf/simulated/terrain/neighbor = get_step(src, d)
		if(istype(neighbor))
			neighbor.update_shadows()
