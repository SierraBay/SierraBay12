/datum/browser
	var/mob/user
	var/title = ""
	var/window_id // window_id is used as the window name for browse and onclose
	var/width = 0
	var/height = 0
	var/atom/ref = null
	var/weakref/source_ref
	var/window_options = "can_close=1;can_minimize=1;can_maximize=0;can_resize=1;titlebar=1;" // window option is set using window_id
	var/list/stylesheets = list()
	var/list/stylesheet_datums = list()
	var/list/scripts = list()
	var/title_image
	var/head_elements
	var/body_elements
	var/head_content = ""
	var/content = ""
	var/title_buttons = ""


/datum/browser/Destroy()
	if(user)
		UnregisterSignal(user, COMSIG_QDELETING)
		user.unset_machine()
		user = null
	ref = null
	source_ref = null
	stylesheet_datums = null
	return ..()


/datum/browser/New(nuser, nwindow_id, ntitle = "", nwidth = 0, nheight = 0, atom/nref = null, skip_common_stylesheet = FALSE)
	set_user(nuser)
	window_id = nwindow_id
	if(ntitle)
		set_title(ntitle)
	width = nwidth
	height = nheight
	source_ref = weakref(nref)
	if(!skip_common_stylesheet)
		add_stylesheet("common", 'html/browser/common.css') // this CSS sheet is common to all UIs

/datum/browser/proc/set_user(mob/new_user)
	if(user)
		UnregisterSignal(user, COMSIG_QDELETING)
	user = new_user
	if(user)
		RegisterSignal(user, COMSIG_QDELETING, PROC_REF(user_deleted))

/datum/browser/proc/user_deleted(datum/source)
	SIGNAL_HANDLER
	user = null

/datum/browser/proc/set_title(ntitle)
	title = format_text(ntitle)

/datum/browser/proc/add_head_content(nhead_content)
	head_content += nhead_content

/datum/browser/proc/set_head_content(nhead_content)
	head_content = nhead_content

/datum/browser/proc/set_title_buttons(ntitle_buttons)
	title_buttons = ntitle_buttons

/datum/browser/proc/set_window_options(nwindow_options)
	window_options = nwindow_options

/datum/browser/proc/set_title_image(ntitle_image)
	//title_image = ntitle_image

/datum/browser/proc/add_stylesheet(name, file)
	if(istype(name, /datum/asset/spritesheet))
		var/datum/asset/spritesheet/sheet = name
		var/asset_name = "spritesheet_[sheet.name].css"
		stylesheets[asset_name] = SSassets.cache[asset_name]
		stylesheet_datums |= sheet
		return
	var/asset_name = "[name].css"
	stylesheets[asset_name] = SSassets.cache[asset_name] || SSassets.transport.register_asset(asset_name, file)

/datum/browser/proc/add_script(name, file)
	var/asset_name = "[ckey(name)].js"
	scripts[asset_name] = SSassets.cache[asset_name] || SSassets.transport.register_asset(asset_name, file)

/datum/browser/proc/get_asset_head()
	var/list/tags = list()
	// [SIERRA-EDIT] - TGUI - Resolve browser asset URLs per client delivery mode.
	for(var/asset_name as anything in stylesheets)
		tags += "<link rel='stylesheet' type='text/css' href='[SSassets.transport.get_asset_url(asset_name, stylesheets[asset_name], user)]'>"
	for(var/asset_name as anything in scripts)
		tags += "<script type='text/javascript' src='[SSassets.transport.get_asset_url(asset_name, scripts[asset_name], user)]'></script>"
	// [/SIERRA-EDIT]
	if(user?.client)
		SSassets.transport.send_assets(user.client, stylesheets)
		SSassets.transport.send_assets(user.client, scripts)
		for(var/datum/asset/spritesheet/sheet as anything in stylesheet_datums)
			sheet.send(user.client)
	return tags.Join()

/datum/browser/proc/get_scaling_head()
	var/client/client = user?.client
	if(!client || !width || !height || client.window_scaling == 1)
		return ""
	if(user.get_preference_value(/datum/client_preference/ui_scale) == GLOB.PREF_YES)
		return ""
	return "<style>body { zoom: [100 / client.window_scaling]%; }</style>"

/datum/browser/proc/set_content(ncontent)
	content = ncontent

/datum/browser/proc/add_content(ncontent)
	content += ncontent

/datum/browser/proc/get_header()
	var/title_attributes = "class='uiTitle'"
	if(title_image)
		title_attributes = "class='uiTitle icon' style='background-image: url([title_image]);'"

	return {"<!DOCTYPE html>
<html>
	<head>
		<meta charset="UTF-8">
		<meta http-equiv="X-UA-Compatible" content="IE=edge" />
		[get_asset_head()]
		[get_setup_styles(user)]
		[head_content]
		[get_scaling_head()]
	</head>
	<body scroll=auto>
		<div class='uiWrapper'>
			[title ? "<div class='uiTitleWrapper'><div [title_attributes]><tt>[title]</tt></div><div class='uiTitleButtons'>[title_buttons]</div></div>" : ""]
			<div class='uiContent'>
	"}

/datum/browser/proc/get_footer()
	return {"
			</div>
		</div>
	</body>
</html>"}

/datum/browser/proc/get_content()
	return {"
	[get_header()]
	[content]
	[get_footer()]
	"}

/datum/browser/proc/open(use_onclose = TRUE)
	if(isnull(window_id))
		log_debug("Browser [title] tried to open with a null ID")
		to_chat(user, SPAN_DANGER("The [title] browser failed a sanity check. Please report this issue."))
		return
	if(!user?.client)
		return
	var/window_size = ""
	if(width && height)
		var/scaling = user.get_preference_value(/datum/client_preference/ui_scale) == GLOB.PREF_YES ? user.client.window_scaling : 1
		window_size = "size=[round(width * scaling)]x[round(height * scaling)];"
	show_browser(user, get_content(), "window=[window_id];[window_size][window_options]")
	if(use_onclose)
		setup_onclose()

/datum/browser/proc/setup_onclose(attempt = 0)
	if(!user?.client || isnull(window_id))
		return
	if(!winexists(user, window_id))
		if(attempt < 10)
			addtimer(new Callback(src, PROC_REF(setup_onclose), attempt + 1), 1)
		return
	var/atom/source = source_ref?.resolve()
	if(!source)
		source_ref = null
	onclose(user, window_id, source)

/datum/browser/proc/update(force_open = FALSE, use_onclose = TRUE)
	if(isnull(window_id) || !user?.client)
		return
	if(force_open)
		open(use_onclose)
	else
		send_output(user, get_content(), "[window_id].browser")

/datum/browser/proc/close()
	if(isnull(window_id))
		log_debug("Browser [title] tried to close with a null ID")
		return
	if(user?.client)
		close_browser(user, "window=[window_id]")

// This will allow you to show an icon in the browse window
// This is added to mob so that it can be used without a reference to the browser object
// There is probably a better place for this...
/mob/proc/browse_rsc_icon(icon, icon_state, dir = -1)
	/*
	var/icon/I
	if (dir >= 0)
		I = new /icon(icon, icon_state, dir)
	else
		I = new /icon(icon, icon_state)
		dir = "default"

	var/filename = "[ckey("[icon]_[icon_state]_[dir]")].png"
	send_rsc(src, I, filename)
	return filename
	*/


// Registers the on-close verb for a browse window (client/verb/.windowclose)
// this will be called when the close-button of a window is pressed.
//
// This is usually only needed for devices that regularly update the browse window,
// e.g. canisters, timers, etc.
//
// windowid should be the specified window name
// e.g. code is	: show_browser(user, text, "window=fred")
// then use 	: onclose(user, "fred")
//
// Optionally, specify the "ref" parameter as the controlled atom (usually src)
// to pass a "close=1" parameter to the atom's Topic() proc for special handling.
// Otherwise, the user mob's machine var will be reset directly.
//
/proc/onclose(mob/user, windowid, atom/ref=null)
	if(!user || !user.client) return
	var/param = "null"
	if(ref)
		param = "\ref[ref]"

	// [SIERRA-EDIT] TGUI: Aurora #20734 installs the handler without a delayed thread.
	winset(user, windowid, "on-close=\".windowclose [param]\"")
	// [/SIERRA-EDIT]

//	log_debug("OnClose [user]: [windowid] : ["on-close=\".windowclose [param]\""]")



// the on-close client verb
// called when a browser popup window is closed after registering with proc/onclose()
// if a valid atom reference is supplied, call the atom's Topic() with "close=1"
// otherwise, just reset the client mob's machine var.
//
/client/verb/windowclose(atomref as text)
	set hidden = 1						// hide this verb from the user's panel
	set name = ".windowclose"			// no autocomplete on cmd line

//	log_debug("windowclose: [atomref]")

	if(atomref!="null")				// if passed a real atomref
		var/atom/hsrc = locate(atomref)	// SIERRA-EDIT: typed close callback target.
		if(hsrc)
//			log_debug("[src] Topic [href] [hsrc]")

			usr = src.mob
			src.Topic("close=1", list("close"="1"), hsrc)	// this will direct to the atom's
			return										// Topic() proc via client.Topic()

	// no atomref specified (or not found)
	// so just reset the user mob's machine var
	if(src && src.mob)
//		log_debug("[src] was [src.mob.machine], setting to null")

		src.mob.unset_machine()
	return


// Hook for mods to inject extra <link>/<style> tags into the character setup <head>.
// Call send_rsc() for any external files, then return the HTML tags as a string.
/datum/preferences/proc/get_setup_styles(mob/user)
	return ""
