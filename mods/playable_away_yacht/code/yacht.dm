/obj/overmap/visitable/ship/playable_yacht
	name = "private yacht"
	desc = "Sensor array is detecting a small vessel with unknown lifeforms on board."
	color = "#ffc966"
	vessel_mass = 3000
	max_speed = 1/(2 SECONDS)
	initial_restricted_waypoints = list(
		"Charon" = list("nav_playable_yacht_charon")
	)
	initial_generic_waypoints = list(
		"nav_playable_yacht_1",
		"nav_playable_yacht_2",
		"nav_playable_yacht_3",
		"nav_playable_yacht_antag"
	)
	var/ship_name

/obj/overmap/visitable/ship/playable_yacht/New(nloc, max_x, max_y)
	ship_name = "IPV [pick("Razorshark", "Aurora", "Lighting", "Pequod", "Anansi", "Polaris", "Heraclitus", "Quebec", "Lancer", "Stardiver", "Paradox", "Aomori", "Logos")]"
	name = "[ship_name], \a [name]"
	..()

/datum/map_template/ruin/away_site/playable_yacht
	name = "Playable Yacht"
	id = "awaysite_playable_yach"
	description = "Expensive recreational boat"
	prefix = "mods/playable_away_yacht/maps/"
	suffixes = list("yacht.dmm")
	spawn_cost = 0.5
	player_cost = 2
	spawn_weight = 0.67
	area_usage_test_exempted_root_areas = list(/area/playable_yacht)


/singleton/submap_archetype/yacht
	descriptor = "established yacht"
	crew_jobs = list(/datum/job/submap/yachtman)

/datum/job/submap/yachtman
	title = "Yachtman"
	info = "Ты, устав от богатой жизни, с друзьями путешествуешь по бескрайнему космосу, в поисках интересной жизни."
	total_positions = 2
	outfit_type = /singleton/hierarchy/outfit/job/yachtman
	economic_power = 5


/singleton/hierarchy/outfit/job/yachtman
	name = OUTFIT_JOB_NAME("Yachtman")
	id_types = null

/obj/submap_landmark/spawnpoint/yachtman_spawn
	name = "Yachtman"

/obj/submap_landmark/joinable_submap/yachtman
	name = "established yacht"
	archetype = /singleton/submap_archetype/yacht


/area/playable_yacht
	icon = 'mods/playable_away_yacht/icons/yacht_icons.dmi'

/area/playable_yacht/bridge
	name = "\improper Yacht Bridge"
	icon_state = "bridge"

/area/playable_yacht/living
	name = "\improper Yacht Living"
	icon_state = "living"

/area/playable_yacht/engine
	name = "\improper Yacht Engine"
	icon_state = "engine"


/obj/shuttle_landmark/nav_playable_yacht/nav1
	name = "Playable Yacht Navpoint #1"
	landmark_tag = "nav_playable_yacht_1"

/obj/shuttle_landmark/nav_playable_yacht/nav2
	name = "Playable Yacht Navpoint #2"
	landmark_tag = "nav_playable_yacht_2"

/obj/shuttle_landmark/nav_playable_yacht/nav3
	name = "Playable Yacht Navpoint #3"
	landmark_tag = "nav_playable_yacht_3"

/obj/shuttle_landmark/nav_playable_yacht/nav4
	name = "Playable Yacht Navpoint #4"
	landmark_tag = "nav_playable_yacht_antag"

/obj/shuttle_landmark/nav_playable_yacht/charon
	name = "Playable Yacht Navpoint Charon Dock"
	landmark_tag = "nav_playable_yacht_charon"


/obj/machinery/power/smes/buildable/preset/playable_yacht
	uncreated_component_parts = list(
		/obj/item/stock_parts/smes_coil/super_io = 2,
		/obj/item/stock_parts/smes_coil/super_capacity = 2
	)
	_input_maxed = TRUE
	_output_maxed = TRUE
	_input_on = TRUE
	_output_on = TRUE
	_fully_charged = TRUE

/obj/machinery/power/apc/playable_yacht
	req_access = list()

/obj/machinery/alarm/playable_yacht
	req_access = list()


// Окна и решётки яхты не смузятся с створками, что-бы не было уродска
/obj/structure/window/reinforced/full/playable_yacht
	noblend_objects = list(/obj/machinery/door/window, /obj/machinery/door/blast)

/obj/wingrille_spawn/reinforced/full/playable_yacht
	win_path = /obj/structure/window/reinforced/full/playable_yacht

/obj/wingrille_spawn/reinforced/full/playable_yacht/handle_grille_spawn(obj/structure/grille/G)
	G.noblend_objects = list(/obj/machinery/door/window, /obj/machinery/door/blast)
	G.update_connections()
	G.update_icon()


// Затычки потому что юниттесты
/obj/floor_decal/corner/darkblue/diagonal

/obj/item/storage/firstaid/brute

/obj/structure/bed/sofa/l/black

/obj/structure/bed/sofa/r/black
