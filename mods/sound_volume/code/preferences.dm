/datum/preferences
	var/list/sound_volumes = list()
	var/datum/category_item/player_setup_item/player_global/sound_volume/sound_volume_item


// Item with no content of its own: stores the volumes and takes links from the sound group in Settings
/datum/category_item/player_setup_item/player_global/sound_volume
	name = "Sound"
	sort_order = 6


/datum/category_item/player_setup_item/player_global/sound_volume/New()
	..()
	pref.sound_volume_item = src


/datum/category_item/player_setup_item/player_global/sound_volume/load_preferences(datum/pref_record_reader/R)
	pref.sound_volumes = R.read("sound_volumes")


/datum/category_item/player_setup_item/player_global/sound_volume/save_preferences(datum/pref_record_writer/W)
	W.write("sound_volumes", pref.sound_volumes)


/datum/category_item/player_setup_item/player_global/sound_volume/sanitize_preferences()
	var/list/old_volumes = islist(pref.sound_volumes) ? pref.sound_volumes : list()
	pref.sound_volumes = list()
	for (var/singleton/sound_volume/volume as anything in GET_SINGLETON_SUBTYPE_LIST(/singleton/sound_volume))
		if (volume.slider)
			pref.sound_volumes[volume.key] = sanitize_integer(old_volumes[volume.key], 0, 100, volume.default_volume)


/datum/category_item/player_setup_item/player_global/sound_volume/content(mob/user)
	return ""


/// Goes through the setup item: same access as the rest of Character Setup (the player or an admin)
/datum/category_item/player_setup_item/player_global/sound_volume/OnTopic(href, list/href_list, mob/user)
	if (!pref.sound_volume_topic(href_list, "setup"))
		return ..()
	// The owner's window is not redrawn so the slider under the cursor isn't reset (set_preference redraws on Yes/No).
	// An admin editing someone else's setup gets their window redrawn here
	return user?.client == pref.client ? TOPIC_HANDLED : TOPIC_REFRESH


/// Table rows: Yes/No and a slider (if the category has one) for every available category
/proc/sound_volume_rows_html(client/C, datum/link_target)
	RETURN_TYPE(/list)
	. = list()
	var/datum/preferences/prefs = C?.prefs
	if (!prefs || !link_target)
		return
	var/href = "byond://?src=\ref[link_target]"
	var/slider_style = "accent-color: var(--accent, #40628a); background: none; border: none; box-shadow: none; padding: 0; margin: 0 4px; width: 160px; vertical-align: middle;"
	for (var/singleton/sound_volume/volume as anything in get_sound_volumes())
		var/datum/client_preference/toggle = get_client_preference(volume.preference)
		if (!toggle || !toggle.may_set(C.mob))
			continue
		var/selected = C.get_preference_value(volume.preference)
		var/row = "<tr><td style='white-space: nowrap;'>[toggle.description]: </td>"
		for (var/option in list(GLOB.PREF_YES, GLOB.PREF_NO))
			row += "<td><a class='[selected == option ? "linkOn" : ""]' href='[href];set_sound_toggle=[volume.key];value=[option]'><b>[option]</b></a></td>"
		if (volume.slider)
			var/value = prefs.get_sound_volume(volume.type)
			var/label_id = "sound_volume_[volume.key]"
			row += "<td style='white-space: nowrap;'><input type='range' min='0' max='100' step='1' value='[value]' style='[slider_style]'"
			row += " oninput=\"document.getElementById('[label_id]').innerHTML = this.value + '%';\""
			row += " onchange=\"window.location.href = '[href];set_sound_volume=[volume.key];value=' + this.value;\">"
			row += " <span id='[label_id]' style='display: inline-block; min-width: 40px; text-align: right;'>[value]%</span></td>"
		. += row + "</tr>"


/// For Settings: a separate table inside the shared one, so the sliders don't stretch its columns
/proc/sound_volume_settings_html(datum/preferences/prefs)
	var/list/rows = sound_volume_rows_html(prefs?.client, prefs?.sound_volume_item)
	if (!length(rows))
		return ""
	return "</table><table>[jointext(rows, "")]</table><table>"


/// Redraws open windows; skip is the one that updates itself ("setup" or "popup")
/client/proc/refresh_sound_volume_windows(skip)
	set waitfor = FALSE
	if (skip != "popup" && winget(src, "sound_volume", "is-visible") == "true")
		get_sound_volume_panel().open()
	if (skip != "setup" && prefs && mob && winget(src, "preferences_window", "is-visible") == "true")
		prefs.update_setup_window(mob)


/datum/sound_volume_panel
	var/client/holder


/datum/sound_volume_panel/New(client/C)
	..()
	holder = C


/datum/sound_volume_panel/proc/open()
	if (!holder?.mob)
		return
	var/list/rows = sound_volume_rows_html(holder, src)
	var/datum/browser/popup = new(holder.mob, "sound_volume", "Sound Volume", 570, 86 + 28 * max(length(rows), 1))
	popup.set_content("<table>[jointext(rows, "")]</table><div style='margin-top: 8px;'><a href='byond://?src=\ref[src];stop_sounds=1'><b>Stop All Sounds</b></a></div>")
	popup.open(FALSE)


/datum/sound_volume_panel/Topic(href, list/href_list)
	if (!holder?.prefs || usr?.client != holder)
		return TRUE

	if (href_list["stop_sounds"])
		holder.stop_sounds()
		return TRUE
	if (holder.prefs.sound_volume_topic(href_list, "popup"))
		return TRUE
	return ..()


/client
	var/datum/sound_volume_panel/sound_volume_panel


/client/proc/get_sound_volume_panel()
	RETURN_TYPE(/datum/sound_volume_panel)
	if (!sound_volume_panel)
		sound_volume_panel = new(src)
	return sound_volume_panel


/client/verb/sound_volume()
	set name = "Sound Volume"
	set category = "OOC"
	set desc = "Turn sounds on or off and change their volume."

	get_sound_volume_panel().open()
