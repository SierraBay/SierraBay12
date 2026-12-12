/datum/unit_test/movement
	name = "MOVEMENT template"
	template = /datum/unit_test/movement
	async = 0

/datum/unit_test/movement/force_move_shall_trigger_crossed_when_entering_turf
	name = "MOVEMENT - Force Move Shall Trigger Crossed When Entering Turf"

/datum/unit_test/movement/force_move_shall_trigger_crossed_when_entering_turf/start_test()
	var/turf/start = get_safe_turf()
	var/turf/target = get_step(start, NORTH)

	var/obj/mover = new /obj/test(start, 1)
	var/obj/test/crossed_obj/crossed = new(target, 1)

	mover.forceMove(target)

	if(!crossed.crossers)
		fail("The target object was never crossed.")
	else if(length(crossed.crossers) != 1)
		fail("The target object was crossed [length(crossed.crossers)] times, expected 1.")
	else
		pass("The target was crossed 1 time.")

	qdel(mover)
	qdel(crossed)
	return TRUE

/datum/unit_test/movement/force_move_shall_trigger_entered
	name = "MOVEMENT - Force Move Shall Trigger Entered"

/datum/unit_test/movement/force_move_shall_trigger_entered/start_test()
	var/turf/start = get_safe_turf()
	var/obj/mover = new /obj/test(start, 1)
	var/obj/test/entered_obj/target = new(start, 1)

	mover.forceMove(target)

	if(!target.enterers)
		fail("The target object was never entered.")
	else if(length(target.enterers) != 1)
		fail("The target object was entered [length(target.enterers)] times, expected 1.")
	else
		pass("The target was entered 1 time.")

	qdel(mover)
	qdel(target)
	return TRUE

/datum/unit_test/movement/ghost_abstract_movement
	name = "MOVEMENT - Ghost Steps Glide and Ignore Collision"

/datum/unit_test/movement/ghost_abstract_movement/start_test()
	var/turf/start = get_safe_turf()
	var/turf/diagonal = get_step(start, NORTHEAST)
	var/mob/observer/ghost/ghost = get_named_instance(/mob/observer/ghost, start, "Ghost")
	var/mob/observer/ghost/follower = get_named_instance(/mob/observer/ghost, start, "Follower")
	var/obj/test/crossed_obj/blocker = new(diagonal, 1)
	blocker.density = TRUE
	follower.start_following(ghost)
	ghost.start_following(blocker)
	ghost.forceMove(start)
	blocker.crossers = null

	ghost.SelfMove(NORTHEAST)
	if(ghost.loc != diagonal || ghost.glide_size != 32 || ghost.dir != NORTHEAST)
		fail("The ghost did not glide diagonally onto the blocked tile.")
	if(ghost.following || follower.loc != diagonal || follower.following != ghost)
		fail("A manual step did not release the ghost's target or notify its follower.")
	ghost.SelfMove(SOUTHWEST)
	if(ghost.loc != diagonal)
		fail("The ghost took a second step on the same tick.")
	var/turf/teleport_target = locate(start.x, start.y, start.z == 1 ? 2 : 1) || start
	ghost.forceMove(teleport_target)
	if(ghost.loc != teleport_target || follower.loc != teleport_target)
		fail("A same-tick teleport failed to move the ghost and its follower.")
	if((ghost in blocker.crossers) || (follower in blocker.crossers))
		fail("Abstract ghost movement triggered a physical Crossed callback.")

	qdel(follower)
	qdel(ghost)
	qdel(blocker)
	return TRUE

/obj/test/crossed_obj
	var/list/crossers

/obj/test/crossed_obj/Crossed(crosser)
	if(!crossers)
		crossers = list()
	crossers += crosser

/obj/test/entered_obj
	var/list/enterers

/obj/test/entered_obj/Entered(enterer)
	if(!enterers)
		enterers = list()
	enterers += enterer
