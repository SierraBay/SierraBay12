/turf/simulated/terrain/proc/set_height(new_height)
	pseudo_z = new_height
	icon_state = "terrain[pseudo_z]"

/datum/random_map/noise/terrain
	descriptor = "terrain heightmap"
	cell_range = 255
	random_variance_chance = 30
	random_element = 1

	var/min_height = 1
	var/max_height = 4
	var/smooth_passes = 2
	var/list/height_thresholds = list(70, 150, 205)

/datum/random_map/noise/terrain/proc/value_to_height(value)
	for(var/i = 1 to length(height_thresholds))
		if(value < height_thresholds[i])
			return i
	return max_height

/datum/random_map/noise/terrain/generate_map()
	. = ..()
	for(var/pass = 1 to smooth_passes)
		smooth_heightmap()
	return 1

/datum/random_map/noise/terrain/proc/smooth_heightmap()
	var/list/old_map = map.Copy()
	for(var/x = 1 to limit_x)
		for(var/y = 1 to limit_y)
			var/sum = 0
			var/count = 0
			for(var/dx = -1 to 1)
				for(var/dy = -1 to 1)
					var/nx = x + dx
					var/ny = y + dy
					if(nx < 1 || ny < 1 || nx > limit_x || ny > limit_y)
						continue
					sum += old_map[get_map_cell(nx, ny)]
					count++
			if(count)
				map[get_map_cell(x, y)] = round(sum / count)

/datum/random_map/noise/terrain/get_map_char(value)
	return "[value_to_height(value)]"

/datum/random_map/noise/terrain/apply_to_turf(x, y)
	var/current_cell = get_map_cell(x, y)
	if(!current_cell)
		return 0
	var/turf/T = locate((origin_x - 1) + x, (origin_y - 1) + y, origin_z)
	if(!T)
		return 0

	var/height = value_to_height(map[current_cell])

	T.ChangeTurf(/turf/simulated/terrain)
	var/turf/simulated/terrain/new_turf = locate(T.x, T.y, T.z)
	if(istype(new_turf))
		new_turf.set_height(height)
	return new_turf
/*
/client/proc/generate_terrain()
	set category = "Debug"
	set name = "Generate Terrain"
	set desc = "Generates a 4-level heightmap terrain on the current z-level."

	if(!check_rights(R_FUN))
		return

	var/mob/M = mob
	if(!M || !M.loc)
		return
	var/turf/T = get_turf(M)

	var/size = input(src, "Map size (power of two + 1 is best: 33, 65, 129, 255).", "Terrain", 65) as null|num
	if(!size)
		return
	size = max(9, min(size, 255))

	if(alert(src, "Generate [size]x[size] terrain starting at your position? This replaces turfs.", "Terrain", "Yes", "No") != "Yes")
		return

	log_and_message_admins("generated a [size]x[size] terrain at [T.x],[T.y],[T.z].")
	new /datum/random_map/noise/terrain(null, T.x, T.y, T.z, size, size)
*/
