
// Keep these two together, they *must* be defined on both
// If /client ever becomes /datum/client or similar, they can be merged
/datum/proc/get_view_variables_header()
	return "<b>[src]</b>"

/atom/get_view_variables_header()
	// [SIERRA-EDIT] - HREF_SECURITY
	var/href_token = HrefToken()
	return {"
		<a href='byond://?_src_=vars;[href_token];datumedit=\ref[src];varnameedit=name'><b>[src]</b></a>
		<br><span style='font-size: 10px'>
		<a href='byond://?_src_=vars;[href_token];rotatedatum=\ref[src];rotatedir=left'><=</a>
		<a href='byond://?_src_=vars;[href_token];datumedit=\ref[src];varnameedit=dir'>[dir2text(dir)]</a>
		<a href='byond://?_src_=vars;[href_token];rotatedatum=\ref[src];rotatedir=right'>=></a>
		</span>
		"}
	// [/SIERRA-EDIT]

/atom/movable/get_view_variables_options()
	// [SIERRA-EDIT] - HREF_SECURITY
	var/href_token = HrefToken()
	return ..() + {"
		<option value='?_src_=vars;[href_token];addmovementhandler=\ref[src]'>Add Movement Handler</option>
		<option value='?_src_=vars;[href_token];removemovementhandler=\ref[src]'>Remove Movement Handler</option>
		"}
	// [/SIERRA-EDIT]

/mob/living/get_view_variables_header()
	// [SIERRA-EDIT] - HREF_SECURITY
	var/href_token = HrefToken()
	return {"
		<a href='byond://?_src_=vars;[href_token];rename=\ref[src]'><b>[src]</b></a><span style='font-size: 10px'>
		<br><a href='byond://?_src_=vars;[href_token];rotatedatum=\ref[src];rotatedir=left'><=</a> <a href='byond://?_src_=vars;[href_token];datumedit=\ref[src];varnameedit=dir'>[dir2text(dir)]</a> <a href='byond://?_src_=vars;[href_token];rotatedatum=\ref[src];rotatedir=right'>=></a>
		<br><a href='byond://?_src_=vars;[href_token];datumedit=\ref[src];varnameedit=ckey'>[ckey ? ckey : "No ckey"]</a> / <a href='byond://?_src_=vars;[href_token];datumedit=\ref[src];varnameedit=real_name'>[real_name ? real_name : "No real name"]</a>
		<br>
		BRUTE:<a href='byond://?_src_=vars;[href_token];mobToDamage=\ref[src];adjustDamage=brute'>[getBruteLoss()]</a>
		FIRE:<a href='byond://?_src_=vars;[href_token];mobToDamage=\ref[src];adjustDamage=fire'>[getFireLoss()]</a>
		TOXIN:<a href='byond://?_src_=vars;[href_token];mobToDamage=\ref[src];adjustDamage=toxin'>[getToxLoss()]</a>
		OXY:<a href='byond://?_src_=vars;[href_token];mobToDamage=\ref[src];adjustDamage=oxygen'>[getOxyLoss()]</a>
		CLONE:<a href='byond://?_src_=vars;[href_token];mobToDamage=\ref[src];adjustDamage=clone'>[getCloneLoss()]</a>
		BRAIN:<a href='byond://?_src_=vars;[href_token];mobToDamage=\ref[src];adjustDamage=brain'>[getBrainLoss()]</a>
		</span>
		"}
	// [/SIERRA-EDIT]

// Same for these as for get_view_variables_header() above
/datum/proc/get_view_variables_options()
	return ""

/mob/get_view_variables_options()
	// [SIERRA-EDIT] - HREF_SECURITY
	var/href_token = HrefToken()
	return ..() + {"
		<option value='?_src_=vars;[href_token];mob_player_panel=\ref[src]'>Show player panel</option>
		<option>---</option>
		<option value='?_src_=vars;[href_token];give_spell=\ref[src]'>Give Spell</option>
		<option value='?_src_=vars;[href_token];give_disease2=\ref[src]'>Give Disease</option>
		<option value='?_src_=vars;[href_token];give_disease=\ref[src]'>Give TG-style Disease</option>
		<option value='?_src_=vars;[href_token];godmode=\ref[src]'>Toggle Godmode</option>
		<option value='?_src_=vars;[href_token];build_mode=\ref[src]'>Toggle Build Mode</option>

		<option value='?_src_=vars;[href_token];ninja=\ref[src]'>Make Space Ninja</option>
		<option value='?_src_=vars;[href_token];make_skeleton=\ref[src]'>Make 2spooky</option>

		<option value='?_src_=vars;[href_token];direct_control=\ref[src]'>Assume Direct Control</option>
		<option value='?_src_=vars;[href_token];drop_everything=\ref[src]'>Drop Everything</option>

		<option value='?_src_=vars;[href_token];regenerateicons=\ref[src]'>Regenerate Icons</option>
		<option value='?_src_=vars;[href_token];addlanguage=\ref[src]'>Add Language</option>
		<option value='?_src_=vars;[href_token];remlanguage=\ref[src]'>Remove Language</option>
		<option value='?_src_=vars;[href_token];addorgan=\ref[src]'>Add Organ</option>
		<option value='?_src_=vars;[href_token];remorgan=\ref[src]'>Remove Organ</option>

		<option value='?_src_=vars;[href_token];fix_nano=\ref[src]'>Fix NanoUI</option>

		<option value='?_src_=vars;[href_token];addverb=\ref[src]'>Add Verb</option>
		<option value='?_src_=vars;[href_token];remverb=\ref[src]'>Remove Verb</option>
		<option>---</option>
		<option value='?_src_=vars;[href_token];gib=\ref[src]'>Gib</option>
		<option value='?_src_=vars;[href_token];explode=\ref[src]'>Trigger explosion</option>
		<option value='?_src_=vars;[href_token];emp=\ref[src]'>Trigger EM pulse</option>
		"}
	// [/SIERRA-EDIT]

/mob/living/get_view_variables_options()
	// [SIERRA-EDIT] - HREF_SECURITY
	var/href_token = HrefToken()
	return ..() + {"
		<option value='?_src_=vars;[href_token];addaura=\ref[src]'>Add Aura</option>
		<option value='?_src_=vars;[href_token];removeaura=\ref[src]'>Remove Aura</option>
		<option value='?_src_=vars;[href_token];debug_mob_ai=\ref[src]'>Toggle AI Debug Output</option>
		<option value='?_src_=vars;[href_token];settrait=\ref[src]'>Set Trait</option>
		<option value='?_src_=vars;[href_token];removetrait=\ref[src]'>Remove Trait</option>
		"}
	// [/SIERRA-EDIT]

/mob/living/carbon/human/get_view_variables_options()
	// [SIERRA-EDIT] - HREF_SECURITY
	var/href_token = HrefToken()
	return ..() + {"
		<option value='?_src_=vars;[href_token];setspecies=\ref[src]'>Set Species</option>
		<option value='?_src_=vars;[href_token];dressup=\ref[src]'>Dressup</option>
		<option value='?_src_=vars;[href_token];makeai=\ref[src]'>Make AI</option>
		<option value='?_src_=vars;[href_token];makerobot=\ref[src]'>Make cyborg</option>
		<option value='?_src_=vars;[href_token];makemonkey=\ref[src]'>Make monkey</option>
		<option value='?_src_=vars;[href_token];makealien=\ref[src]'>Make alien</option>
		<option value='?_src_=vars;[href_token];makeslime=\ref[src]'>Make slime</option>
		"}
	// [/SIERRA-EDIT]

/obj/get_view_variables_options()
	// [SIERRA-EDIT] - HREF_SECURITY
	var/href_token = HrefToken()
	return ..() + {"
		<option value='?_src_=vars;[href_token];delthis=\ref[src]'>Delete instance</option>
		<option value='?_src_=vars;[href_token];delall=\ref[src]'>Delete all of type</option>
		<option value='?_src_=vars;[href_token];explode=\ref[src]'>Trigger explosion</option>
		<option value='?_src_=vars;[href_token];emp=\ref[src]'>Trigger EM pulse</option>
		"}
	// [/SIERRA-EDIT]

/turf/get_view_variables_options()
	// [SIERRA-EDIT] - HREF_SECURITY
	var/href_token = HrefToken()
	return ..() + {"
		<option value='?_src_=vars;[href_token];explode=\ref[src]'>Trigger explosion</option>
		<option value='?_src_=vars;[href_token];emp=\ref[src]'>Trigger EM pulse</option>
		"}
	// [/SIERRA-EDIT]

/datum/proc/get_variables()
	var/list/hidden = VV_hidden()
	if (!hidden)
		return list()
	. = vars - hidden
	if(!usr || !check_rights(R_ADMIN|R_DEBUG, FALSE))
		. -= VV_secluded()

/datum/proc/get_variable_value(varname)
	return vars[varname]

/datum/proc/set_variable_value(varname, value)
	vars[varname] = value

/datum/proc/get_initial_variable_value(varname)
	return initial(vars[varname])

/datum/proc/make_view_variables_variable_entry(varname, value, hide_watch = 0)
	// [SIERRA-EDIT] - HREF_SECURITY
	var/href_token = HrefToken()
	return {"
			(<a href='byond://?_src_=vars;[href_token];datumedit=\ref[src];varnameedit=[varname]'>E</a>)
			(<a href='byond://?_src_=vars;[href_token];datumchange=\ref[src];varnamechange=[varname]'>C</a>)
			(<a href='byond://?_src_=vars;[href_token];datummass=\ref[src];varnamemass=[varname]'>M</a>)
			[hide_watch ? "" : "(<a href='byond://?_src_=vars;[href_token];datumwatch=\ref[src];varnamewatch=[varname]'>W</a>)"]
			"}
	// [/SIERRA-EDIT]

// No mass editing of clients
/client/make_view_variables_variable_entry(varname, value, hide_watch = 0)
	// [SIERRA-EDIT] - HREF_SECURITY
	var/href_token = HrefToken()
	return {"
			(<a href='byond://?_src_=vars;[href_token];datumedit=\ref[src];varnameedit=[varname]'>E</a>)
			(<a href='byond://?_src_=vars;[href_token];datumchange=\ref[src];varnamechange=[varname]'>C</a>)
			[hide_watch ? "" : "(<a href='byond://?_src_=vars;[href_token];datumwatch=\ref[src];varnamewatch=[varname]'>W</a>)"]
			"}
	// [/SIERRA-EDIT]

// These methods are all procs and don't use stored lists to avoid VV exploits

// The following vars cannot be viewed by anyone or, if null, no variables can be viewed.
/datum/proc/VV_hidden()
	return list()

// The following vars can only be viewed by R_ADMIN|R_DEBUG
/datum/proc/VV_secluded()
	return list()

/datum/configuration/VV_secluded()
	return vars


// The following vars cannot be edited by anyone
/datum/proc/VV_static()
	return list("parent_type", "gc_destroyed", "is_processing")


/atom/VV_static()
	return ..() + list("bound_x", "bound_y", "bound_height", "bound_width", "bounds", "step_x", "step_y", "step_size", "underlays", "overlays")

/client/VV_static()
	return ..() + list("holder", "prefs")

/datum/admins/VV_static()
	return vars

// The following vars require R_DEBUG to edit
/datum/proc/VV_locked()
	return list("vars", "virus", "viruses", "cuffed") //[SIEERA EDIT]

/client/VV_locked()
	return list("vars", "mob")

/mob/VV_locked()
	return ..() + list("client")

// The following vars require R_FUN|R_DEBUG to edit
/datum/proc/VV_icon_edit_lock()
	return list()

/atom/VV_icon_edit_lock()
	return ..() + list("icon", "icon_state", "overlays", "underlays")

// The following vars require R_SPAWN|R_DEBUG to edit
/datum/proc/VV_ckey_edit()
	return list()

/mob/VV_ckey_edit()
	return list("key", "ckey")

/client/VV_ckey_edit()
	return list("key", "ckey")

/datum/proc/may_not_edit_var(user, var_to_edit, silent)
	if (!user)
		return 1
	if (!(var_to_edit in vars))
		if (!silent)
			to_chat(user, SPAN_WARNING("\The [src] does not have a var '[var_to_edit]'"))
		return 2
	if (var_to_edit in VV_static())
		return 3
	if ((var_to_edit in VV_secluded()) && !check_rights(R_ADMIN|R_DEBUG, !silent, user))
		return 4
	if ((var_to_edit in VV_locked()) && !check_rights(R_DEBUG, !silent, user))
		return 5
	if ((var_to_edit in VV_ckey_edit()) && !check_rights(R_SPAWN|R_DEBUG, !silent, user))
		return 6
	if ((var_to_edit in VV_icon_edit_lock()) && !check_rights(R_FUN|R_DEBUG, !silent, user))
		return 7
	return FALSE

/proc/forbidden_varedit_object_types()
 	return list(
		/datum/admins
	)
