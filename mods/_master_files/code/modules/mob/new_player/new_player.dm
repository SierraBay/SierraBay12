/// The job title this player is readying up as - their highest-priority occupation preference. Null if they have none, or no client.
/mob/new_player/proc/get_ready_job_title()
	if (!client?.prefs)
		return null
	var/datum/preferences/prefs = client.prefs
	if (prefs.use_slot_priority_list && length(prefs.slot_priority_list))
		var/datum/preferences_slot/slot = prefs.slot_priority_list[1]
		return slot.job_high
	return prefs.job_high

/mob/new_player/ViewManifest()
	if(usr.get_preference_value(/datum/client_preference/show_nanoui_start) == GLOB.PREF_NO)
		return ..()
	var/datum/nano_module/manifest/ui = new /datum/nano_module/manifest(usr)
	ui.ui_interact(usr)

/mob/new_player/LateChoices()
	if(usr.get_preference_value(/datum/client_preference/show_nanoui_start) == GLOB.PREF_NO)
		return ..()
	var/datum/nano_module/joinpanel/ui = locate("joinui_[usr.ckey]")
	if(!ui)
		ui = new /datum/nano_module/joinpanel(usr)
		ui.tag = "joinui_[usr.ckey]"
	ui.ui_interact(usr)

/mob/new_player/Topic(href, href_list)
	if (usr != src)
		return TOPIC_NOACTION
	if (!client)
		return TOPIC_NOACTION

	if(config.discord_verify)
		if(href_list["lobby_ready"] || href_list["observe"] || href_list["late_join"])
			if(!client.discord_id || (client.discord_id && length(client.discord_id) == 32))
				client.load_player_discord(client)
				to_chat(usr, "<span class='danger'>Вам необходимо привязать дискорд-профиль к аккаунту!</span>")
				to_chat(usr, "<span class='warning'>Нажмите 'Привязка Discord' во вкладке 'Special Verbs' для получения инструкций.</span>")
				return TOPIC_NOACTION

			if(config.minimum_byondacc_age && client.player_age <= config.minimum_byondacc_age)
				to_chat(usr, "<span class='danger'>В доступе отказано. Ваш аккаунт BYOND был зарегистрирован относительно недавно. <br> Если вы уверены, что это ошибка, пожалуйста, свяжитесь с администрацией.</span>")
				return TOPIC_NOACTION

	if(href_list["observe"] && !client.holder && config.observer_spawn_allowed)
		var/observer_join_delay = 30 MINUTES
		var/time_remaining = observer_join_delay - round_duration_in_ticks
		if(time_remaining > 0)
			var/wait_time = time_to_readable(Ceilm(time_remaining, 1 SECOND))
			var/message = GLOB.round_start_time ? "You can join as an observer in [wait_time]." : "You can join as an observer [wait_time] after the round starts."
			to_chat(src, SPAN_WARNING(message))
			return TOPIC_HANDLED

	return ..()
