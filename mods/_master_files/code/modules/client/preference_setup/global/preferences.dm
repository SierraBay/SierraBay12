// TGUI
/datum/client_preference/tgui_fancy
	description = "Fancy TGUI"
	key = "TGUI_FANCY"
	options = list(GLOB.PREF_YES, GLOB.PREF_NO)

/datum/client_preference/tgui_input
	description = "TGUI Input"
	key = "TGUI_INPUT"
	options = list(GLOB.PREF_YES, GLOB.PREF_NO)

/datum/client_preference/tgui_input_large
	description = "TGUI Input - Large Buttons"
	key = "TGUI_INPUT_LARGE"
	options = list(GLOB.PREF_YES, GLOB.PREF_NO)

/datum/client_preference/tgui_input_swap
	description = "TGUI Input - Swap Buttons"
	key = "TGUI_INPUT_SWAP"
	options = list(GLOB.PREF_YES, GLOB.PREF_NO)

/datum/client_preference/tgui_lock
	description = "Lock TGUI"
	key = "TGUI_LOCK"
	options = list(GLOB.PREF_YES, GLOB.PREF_NO)
	default_value = GLOB.PREF_NO

/datum/client_preference/ui_scale
	description = "Scale interface with display DPI"
	key = "UI_SCALE"
	options = list(GLOB.PREF_YES, GLOB.PREF_NO)

/datum/client_preference/ui_scale/changed(mob/user, new_value)
	SStgui.update_user_uis(user)

/datum/client_preference/ntos_theme
	description = "NTOS Theme"
	key = "NTOS_THEME"
	options = list(
		"ntos",
		"ntOS95",
		"ntos_darkmode",
		"ntos_lightmode",
		"ntos_terminal",
		"ntos_synth",
		"ntos_cat",
		"ntos_spooky",
	)
	default_value = "ntos"

/datum/client_preference/ntos_theme/changed(mob/user, new_value)
	SStgui.update_user_uis(user)

