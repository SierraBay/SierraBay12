/turf/simulated/terrain
	name = "terrain"
	icon = 'mods/terrain/icons/turf.dmi'
	icon_state = "terrain2"
	var/pseudo_z = 2
	var/shadow_height_diff = 2
	var/shadow_icon = 'mods/terrain/icons/terrain_shadow.dmi'
	var/shadow_state = "shadow"
	var/shadow_edge_mask = 0
	var/shadow_corner_mask = 0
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

/turf/simulated/terrain/proc/get_terrain_shadow(kind, mask)
	var/key = "[kind]-[mask]"
	if(!terrain_shadow_cache[key])
		var/image/I = image(shadow_icon, null, "[shadow_state]_[kind]_[mask]")
		I.layer = TURF_LAYER + 0.1
		terrain_shadow_cache[key] = I
	return terrain_shadow_cache[key]

/turf/simulated/terrain/proc/casts_shadow(turf/T)
	var/turf/simulated/terrain/neighbor = T
	if(!istype(neighbor))
		return FALSE
	return neighbor.pseudo_z - pseudo_z >= shadow_height_diff

/turf/simulated/terrain/proc/update_shadows()
	if(shadow_edge_mask)
		overlays -= get_terrain_shadow("edge", shadow_edge_mask)
	if(shadow_corner_mask)
		overlays -= get_terrain_shadow("corner", shadow_corner_mask)

	var/edge = 0
	if(casts_shadow(get_step(src, NORTH)))
		edge |= NORTH
	if(casts_shadow(get_step(src, SOUTH)))
		edge |= SOUTH
	if(casts_shadow(get_step(src, EAST)))
		edge |= EAST
	if(casts_shadow(get_step(src, WEST)))
		edge |= WEST

	var/corner = 0
	if(!(edge & (NORTH | EAST)) && casts_shadow(get_step(src, NORTHEAST)))
		corner |= NORTH
	if(!(edge & (SOUTH | EAST)) && casts_shadow(get_step(src, SOUTHEAST)))
		corner |= SOUTH
	if(!(edge & (SOUTH | WEST)) && casts_shadow(get_step(src, SOUTHWEST)))
		corner |= EAST
	if(!(edge & (NORTH | WEST)) && casts_shadow(get_step(src, NORTHWEST)))
		corner |= WEST

	shadow_edge_mask = edge
	shadow_corner_mask = corner
	if(edge)
		overlays += get_terrain_shadow("edge", edge)
	if(corner)
		overlays += get_terrain_shadow("corner", corner)

/turf/simulated/terrain/proc/update_shadows_around()
	update_shadows()
	for(var/d in GLOB.alldirs)
		var/turf/simulated/terrain/neighbor = get_step(src, d)
		if(istype(neighbor))
			neighbor.update_shadows()
