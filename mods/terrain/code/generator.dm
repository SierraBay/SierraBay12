/turf/simulated/terrain/proc/set_height(new_height, do_update_shadows = TRUE)
	pseudo_z = new_height
	icon_state = "terrain[pseudo_z]"
	if(do_update_shadows)
		update_shadows_around()

/datum/random_map/noise/terrain
	descriptor = "terrain heightmap"
	random_variance_chance = 30
	random_element = 1

	var/terrain_turf = /turf/simulated/terrain


	var/min_height = 1
	var/max_height = 4
	var/smooth_passes = 2
	var/list/height_thresholds = list(70, 150, 205)

	var/list/height_map
	var/list/cliff_mask

	var/cliff_density = 2     // точек обрыва на 1000 клеток карты
	var/cliff_attempts = 12

	var/cliff_min_area = 12   // минимальный размер участка-обрыва в клетках
	var/cliff_max_area = 60   // максимальный

	var/cliff_min_drop = 2    // минимальный перепад
	var/cliff_max_drop = 3    // максимальный перепад

/datum/random_map/noise/terrain/proc/value_to_height(value)
	for(var/i = 1 to length(height_thresholds))
		if(value < height_thresholds[i])
			return i
	return max_height

/datum/random_map/noise/terrain/generate_map()
	. = ..()
	for(var/pass = 1 to smooth_passes)
		smooth_heightmap()
	build_height_map()
	generate_cliffs()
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

/datum/random_map/noise/terrain/proc/build_height_map()
	height_map = new /list(limit_x * limit_y)
	cliff_mask = new /list(limit_x * limit_y)
	for(var/i = 1 to length(map))
		height_map[i] = value_to_height(map[i])

/datum/random_map/noise/terrain/proc/floor_div(a, b)
	return (a - (a % b)) / b

/datum/random_map/noise/terrain/proc/step_x(x, d)
	return x + ((d & EAST) ? 1 : ((d & WEST) ? -1 : 0))

/datum/random_map/noise/terrain/proc/step_y(y, d)
	return y + ((d & NORTH) ? 1 : ((d & SOUTH) ? -1 : 0))

/datum/random_map/noise/terrain/proc/generate_cliffs()
	if(cliff_density <= 0)
		return
	var/wanted = max(1, round(limit_x * limit_y * cliff_density / 1000))
	var/made = 0
	for(var/attempt = 1 to wanted * cliff_attempts)
		if(made >= wanted)
			break
		if(try_add_cliff(rand(1, limit_x), rand(1, limit_y)))
			made++

/datum/random_map/noise/terrain/proc/try_add_cliff(sx, sy)
	if(cliff_mask[get_map_cell(sx, sy)])
		return FALSE

	var/area_target = rand(cliff_min_area, cliff_max_area)
	var/list/blob = new /list(limit_x * limit_y)
	var/list/bx = list(sx)
	var/list/by = list(sy)
	blob[get_map_cell(sx, sy)] = TRUE
	var/tries = area_target * 6
	while(length(bx) < area_target && tries-- > 0)
		var/i = rand(1, length(bx))
		var/d = pick(GLOB.cardinal)
		var/nx = step_x(bx[i], d)
		var/ny = step_y(by[i], d)
		if(nx < 1 || ny < 1 || nx > limit_x || ny > limit_y)
			continue
		var/cell = get_map_cell(nx, ny)
		if(blob[cell] || cliff_mask[cell])
			continue
		blob[cell] = TRUE
		bx += nx
		by += ny

	var/list/rim_seen = new /list(limit_x * limit_y)
	var/rim_sum = 0
	var/rim_count = 0
	for(var/i = 1 to length(bx))
		for(var/d in GLOB.cardinal)
			var/nx = step_x(bx[i], d)
			var/ny = step_y(by[i], d)
			if(nx < 1 || ny < 1 || nx > limit_x || ny > limit_y)
				continue
			var/cell = get_map_cell(nx, ny)
			if(blob[cell] || rim_seen[cell] || cliff_mask[cell])
				continue
			rim_seen[cell] = TRUE
			rim_sum += height_map[cell]
			rim_count++
	if(!rim_count)
		return FALSE

	var/base = floor_div(rim_sum, rim_count)
	var/max_drop = min(cliff_max_drop, base - min_height)
	if(max_drop < cliff_min_drop)
		return FALSE
	var/drop = rand(cliff_min_drop, max_drop)

	for(var/i = 1 to length(bx))
		var/cell = get_map_cell(bx[i], by[i])
		height_map[cell] = max(min_height, min(height_map[cell], base) - drop)
		cliff_mask[cell] = TRUE
	return TRUE

/datum/random_map/noise/terrain/get_map_char(value)
	return "[value_to_height(value)]"

/datum/random_map/noise/terrain/apply_to_turf(x, y)
	var/current_cell = get_map_cell(x, y)
	if(!current_cell)
		return 0
	var/turf/T = locate((origin_x - 1) + x, (origin_y - 1) + y, origin_z)
	if(!T)
		return 0

	var/height = length(height_map) ? height_map[current_cell] : value_to_height(map[current_cell])

	T.ChangeTurf(terrain_turf)
	var/turf/simulated/terrain/new_turf = locate(T.x, T.y, T.z)
	if(istype(new_turf))
		new_turf.set_height(height, FALSE)
	return new_turf

/datum/random_map/noise/terrain/apply_to_map()
	. = ..()
	update_all_shadows()

/datum/random_map/noise/terrain/proc/update_all_shadows()
	for(var/x = 1 to limit_x)
		for(var/y = 1 to limit_y)
			if(!priority_process)
				CHECK_TICK
			var/turf/simulated/terrain/T = locate((origin_x - 1) + x, (origin_y - 1) + y, origin_z)
			if(istype(T))
				T.update_shadows()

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
