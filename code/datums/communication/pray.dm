/singleton/communication_channel/pray
	name = "PRAY"
	expected_communicator_type = /mob
	log_proc = /proc/log_say
	flags = COMMUNICATION_ADMIN_FOLLOW
	mute_setting = MUTE_PRAY

/singleton/communication_channel/pray/do_communicate(mob/communicator, message, speech_method_type)
	var/image/cross = image('icons/obj/books.dmi',"bible")
	for(var/mob/M in GLOB.player_list)
		if(!M.client)
			continue
		if(M.client.holder && M.client.get_preference_value(/datum/client_preference/staff/show_chat_prayers) == GLOB.PREF_SHOW)
			// [SIERRA-EDIT] - HREF_SECURITY
			var/href_token = HrefToken(TRUE)
			receive_communication(communicator, M, "\[<a href='byond://?_src_=holder;[href_token];adminspawncookie=\ref[communicator]'>SC</a>\] \[<a href='byond://?_src_=holder;[href_token];narrateto=\ref[communicator]'>DN</a>\][SPAN_NOTICE("[icon2html(cross, M)] <b>[SPAN_COLOR("purple", "PRAY: ")][key_name(communicator, 1)]: </b>[message]")]")
			// [/SIERRA-EDIT]
		else if(communicator == M) //Give it to ourselves
			receive_communication(communicator, M, SPAN_NOTICE("[icon2html(cross, M)] <b>You send the prayer, \"[message]\" out into the heavens.</b>"))

/singleton/communication_channel/pray/receive_communication(mob/communicator, mob/receiver, message)
	..()
	sound_to(receiver, 'sound/effects/ding.ogg')
