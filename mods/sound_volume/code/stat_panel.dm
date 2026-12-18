/stat_sound_volume_button
	parent_type = /atom/movable
	simulated = FALSE
	name = "Open"


/stat_sound_volume_button/Click()
	usr?.client?.get_sound_volume_panel().open()


var/global/stat_sound_volume_button/sound_volume_stat_button


/mob/proc/stat_sound_preferences(list/preferences)
	if (!client)
		return
	if (!sound_volume_stat_button)
		sound_volume_stat_button = new
	stat("Sound Volume", sound_volume_stat_button)
	for (var/singleton/sound_volume/volume as anything in GET_SINGLETON_SUBTYPE_LIST(/singleton/sound_volume))
		var/datum/client_preference/toggle = get_client_preference(volume.preference)
		var/stat_client_preference/scp = toggle && preferences[toggle.description]
		if (!scp)
			continue
		var/value = get_preference_value(volume.preference)
		scp.name = value == GLOB.PREF_YES ? "[value] ([client.get_sound_volume(volume.type)]%)" : value
		stat(toggle.description, scp)
