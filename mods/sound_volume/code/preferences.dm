/datum/preferences
	var/list/sound_volumes = list()
	var/datum/category_item/player_setup_item/player_global/sound_volume/sound_volume_item


// Раздел без своего содержимого: хранит громкость и принимает ссылки из группы звука в Settings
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
		pref.sound_volumes[volume.key] = sanitize_integer(old_volumes[volume.key], 0, 100, volume.default_volume)


/datum/category_item/player_setup_item/player_global/sound_volume/content(mob/user)
	return ""


/// Через раздел настроек: те же права, что у всего Character Setup (сам игрок или админ)
/datum/category_item/player_setup_item/player_global/sound_volume/OnTopic(href, list/href_list, mob/user)
	var/switched
	if (href_list["set_sound_volume"])
		switched = pref.set_sound_volume(href_list["set_sound_volume"], href_list["value"])
	else if (href_list["set_sound_toggle"])
		switched = pref.set_sound_toggle(href_list["set_sound_toggle"], href_list["value"])
	else
		return ..()
	pref.client?.refresh_sound_volume_windows("setup")
	// Перерисовка только при смене Yes/No, чтобы не сбивать ползунок под курсором
	return switched ? TOPIC_REFRESH : TOPIC_HANDLED


/proc/sound_volume_rows_html(client/C, datum/link_target)
	var/datum/preferences/prefs = C?.prefs
	if (!prefs || !link_target)
		return ""
	var/href = "byond://?src=\ref[link_target]"
	var/slider_style = "accent-color: var(--accent, #40628a); background: none; border: none; box-shadow: none; padding: 0; margin: 0 4px; width: 160px; vertical-align: middle;"
	. = ""
	for (var/singleton/sound_volume/volume as anything in GET_SINGLETON_SUBTYPE_LIST(/singleton/sound_volume))
		var/datum/client_preference/toggle = get_client_preference(volume.preference)
		if (!toggle || !toggle.may_set(C.mob))
			continue
		var/value = prefs.get_sound_volume(volume.type)
		var/selected = C.get_preference_value(volume.preference)
		var/label_id = "sound_volume_[volume.key]"
		. += "<tr><td style='white-space: nowrap;'>[toggle.description]: </td>"
		for (var/option in list(GLOB.PREF_YES, GLOB.PREF_NO))
			. += "<td><a class='[selected == option ? "linkOn" : ""]' href='[href];set_sound_toggle=[volume.key];value=[option]'><b>[option]</b></a></td>"
		. += "<td style='white-space: nowrap;'><input type='range' min='0' max='100' step='1' value='[value]' style='[slider_style]'"
		. += " oninput=\"document.getElementById('[label_id]').innerHTML = this.value + '%';\""
		. += " onchange=\"window.location.href = '[href];set_sound_volume=[volume.key];value=' + this.value;\">"
		. += " <span id='[label_id]' style='display: inline-block; min-width: 40px; text-align: right;'>[value]%</span></td></tr>"


/// Для Settings: отдельная таблица посреди общей, как в окне OOC, чтобы ползунки не растягивали общие колонки
/proc/sound_volume_settings_html(datum/preferences/prefs)
	var/rows = sound_volume_rows_html(prefs?.client, prefs?.sound_volume_item)
	if (!rows)
		return ""
	return "</table><table>[rows]</table><table>"


/// Перерисовывает открытые окна, skip - то, что обновится само ("setup" или "popup")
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


/datum/sound_volume_panel/Destroy()
	if (holder?.sound_volume_panel == src)
		holder.sound_volume_panel = null
	holder = null
	return ..()


/datum/sound_volume_panel/proc/open()
	if (!holder?.mob)
		return
	var/rows = sound_volume_rows_html(holder, src)
	var/row_count = length(splittext(rows, "<tr>")) - 1
	var/datum/browser/popup = new(holder.mob, "sound_volume", "Sound Volume", 570, 86 + 28 * max(row_count, 1))
	popup.set_content("<table>[rows]</table><div style='margin-top: 8px;'><a href='byond://?src=\ref[src];stop_sounds=1'><b>Stop All Sounds</b></a></div>")
	popup.open(FALSE)


/datum/sound_volume_panel/Topic(href, list/href_list)
	if (!holder?.prefs || usr?.client != holder)
		return TRUE

	if (href_list["stop_sounds"])
		holder.stop_sounds()
		return TRUE

	var/switched
	if (href_list["set_sound_volume"])
		switched = holder.prefs.set_sound_volume(href_list["set_sound_volume"], href_list["value"])
	else if (href_list["set_sound_toggle"])
		switched = holder.prefs.set_sound_toggle(href_list["set_sound_toggle"], href_list["value"])
	else
		return ..()

	holder.refresh_sound_volume_windows("popup")
	if (switched)
		open()
	return TRUE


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
