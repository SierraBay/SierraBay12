/obj/item/music_tape/custom
	name = "dusty tape"
	desc = "A dusty tape, which can hold anything. Only what you need is blow the dust away and you will be able to play it again."

/obj/item/music_tape/custom/attack_self(mob/user)
	if(!ruined && !track)
		if(setup_tape(user))
			var/href_token = HrefToken(TRUE)
			log_and_message_admins("uploaded new sound <a href='byond://?_src_=holder;[href_token];listen_tape_sound=\ref[track.source]'>(preview)</a> in <a href='byond://?_src_=holder;[href_token];adminplayerobservefollow=\ref[src]'>\the [src]</a> with track name \"[track.title]\". <a href='byond://?_src_=holder;[href_token];wipe_tape_data=\ref[src]'>Wipe</A> data.")
		return
	..()

/obj/item/music_tape/custom/proc/setup_tape(mob/user)
	var/new_sound = input(user, "Select sound to upload. You should use only those audio formats which byond can accept. Ogg and module files is a good choice.", "Song Reminiscence: File") as null|sound
	if(isnull(new_sound))
		return FALSE

	var/new_name = input(user, "Name \the [src]:", "Song Reminiscence: Name", "Untitled") as null|text
	if(isnull(new_name))
		return FALSE

	new_name = sanitizeSafe(new_name)

	SetName("tape - \"[new_name]\"")

	if(new_sound && new_name && !track)
		track = new /datum/jukebox_track(new_name, new_sound)
		return TRUE
	return FALSE
