GLOBAL_LIST_EMPTY(round_living_playtime_by_ckey)

/mob/living
	var/tmp/round_playtime_ckey
	var/tmp/round_playtime_started

/mob/living/Login()
	. = ..()
	start_round_playtime()

/mob/living/Logout()
	stop_round_playtime()
	return ..()

/mob/living/set_stat(new_stat)
	var/was_dead = stat == DEAD
	. = ..()
	if(stat == DEAD)
		stop_round_playtime()
	else if(was_dead)
		start_round_playtime()

/mob/living/basic_revival(repair_brain = TRUE)
	. = ..()
	start_round_playtime()

/mob/living/proc/start_round_playtime()
	if(stat == DEAD || !client?.ckey || round_playtime_ckey == client.ckey)
		return
	stop_round_playtime()
	round_playtime_ckey = client.ckey
	round_playtime_started = round_duration_in_ticks

/mob/living/proc/stop_round_playtime()
	if(!round_playtime_ckey)
		return
	GLOB.round_living_playtime_by_ckey[round_playtime_ckey] += round_duration_in_ticks - round_playtime_started
	round_playtime_ckey = null
	round_playtime_started = null

/mob/living/proc/get_round_living_playtime()
	var/player_ckey = client?.ckey
	if(!player_ckey)
		return 0
	var/played_time = GLOB.round_living_playtime_by_ckey[player_ckey] || 0
	if(round_playtime_ckey == player_ckey)
		played_time += round_duration_in_ticks - round_playtime_started
	return played_time
