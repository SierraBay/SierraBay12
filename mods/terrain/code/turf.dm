/turf/simulated/terrain
	name = "terrain"
	icon = 'mods/terrain/icons/turf.dmi'
	icon_state = "terrain2"
	var/pseudo_z = 2

/turf/simulated/terrain/Initialize()
	. = ..()
	icon_state = "terrain[pseudo_z]"

/turf/simulated/terrain/Enter(mob/living/O, turf/simulated/terrain/oldloc)
	if(!istype(oldloc))
		return ..()

	if(!oldloc.pseudo_z || !pseudo_z || pseudo_z == oldloc.pseudo_z)
		return ..()

	O.pixel_y = 4 * pseudo_z - 1
	if(oldloc.pseudo_z == pseudo_z - 1 || oldloc.pseudo_z == pseudo_z + 1 || O.jumping)
		return ..()

	if(oldloc.pseudo_z - 2 >= pseudo_z) // "- 2" это разница в высоте, после которой кукла падает
		if(!O.jumping)
			O.handle_fall_effect()
		return ..()
	else
		return 0
