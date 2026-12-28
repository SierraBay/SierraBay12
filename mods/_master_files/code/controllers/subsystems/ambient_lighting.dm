// Это полная замена, потому что цикл дня и ночи не работает
/datum/ambient_group/set_color(color, multiplier)
	set waitfor = FALSE
	while (busy)
		stoplag()
	if (QDELETED(src))
		return
	multiplier = max(multiplier, 0)
	// Тут кртно шагу освещения тайла потому что копится ошибка округления
	var/light_step = 4 * LIGHTING_ROUND_VALUE
	var/list/new_parts = rgb2num(color)
	var/new_r = round((new_parts[1] / 255) * multiplier, light_step)
	var/new_g = round((new_parts[2] / 255) * multiplier, light_step)
	var/new_b = round((new_parts[3] / 255) * multiplier, light_step)
	var/delta_r = new_r - apparent_r
	var/delta_g = new_g - apparent_g
	var/delta_b = new_b - apparent_b
	if (!delta_r && !delta_g && !delta_b)
		return
	busy = TRUE
	for (var/list/z_turfs as anything in member_turfs_by_z)
		for (var/turf/turf as anything in z_turfs)
			turf.add_ambient_light_raw(delta_r, delta_g, delta_b)
			CHECK_TICK
	apparent_r = new_r
	apparent_g = new_g
	apparent_b = new_b
	busy = FALSE
