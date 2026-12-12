GLOBAL_LIST_EMPTY(icon_dimensions)
GLOBAL_LIST_EMPTY(icon_states_cache)
GLOBAL_LIST_EMPTY(icon_states_cache_lookup)

/// Used because md5ing files stored in the rsc sometimes gives incorrect md5 results.
/// https://www.byond.com/forum/post/2611357
/proc/md5asfile(file)
	var/static/notch = 0
	// its importaint this code can handle md5filepath sleeping instead of hard blocking, if it's converted to use rust_g.
	var/filename
	filename = "tmp/md5asfile.[world.realtime].[world.timeofday].[world.time].[world.tick_usage].[notch]"
	notch = Wrap(notch + 1, 0, 2**15)
	fcopy(file, filename)
	. = rustg_hash_file(RUSTG_HASH_MD5, filename)
	fdel(filename)

/// generates a filename for a given asset.
/// like generate_asset_name(), except returns the rsc reference and the rsc file hash as well as the asset name (sans extension)
/// used so that certain asset files don't have to be hashed twice
/proc/generate_and_hash_rsc_file(file, dmi_file_path)
	var/rsc_ref = fcopy_rsc(file)
	var/hash
	//if we have a valid dmi file path we can trust md5'ing the rsc file because we know it doesn't have the bug described in http://www.byond.com/forum/post/2611357
	if(dmi_file_path)
		hash = md5(rsc_ref)
	else //otherwise, we need to do the expensive fcopy() workaround
		hash = md5asfile(rsc_ref)

	return list(rsc_ref, hash, "asset.[hash]")

/// Generate a filename for this asset
/// The same asset will always lead to the same asset name
/// (Generated names do not include file extention.)
/proc/generate_asset_name(file)
	return "asset.[md5(fcopy_rsc(file))]"

/proc/log_asset(message)
	log_debug(message)

///given a text string, returns whether it is a valid dmi icons folder path
/proc/is_valid_dmi_file(icon_path)
	if(!istext(icon_path) || !length(icon_path))
		return FALSE

	var/is_in_icon_folder = findtextEx(icon_path, "icons/") || findtextEx(icon_path, "mods/") || findtextEx(icon_path, "code/") || findtextEx(icon_path, "maps/") || findtextEx(icon_path, "nano/")
	var/is_dmi_file = findtextEx(icon_path, ".dmi")

	if(is_in_icon_folder && is_dmi_file)
		return TRUE
	return FALSE

/// given an icon object, dmi file path, or atom/image/mutable_appearance, attempts to find and return an associated dmi file path.
/// a weird quirk about dm is that /icon objects represent both compile-time or dynamic icons in the rsc,
/// but stringifying rsc references returns a dmi file path
/// ONLY if that icon represents a completely unchanged dmi file from when the game was compiled.
/// so if the given object is associated with an icon that was in the rsc when the game was compiled, this returns a path. otherwise it returns FALSE
/proc/get_icon_dmi_path(icon/icon)
	/// the dmi file path we attempt to return if the given object argument is associated with a stringifiable icon
	/// if successful, this looks like "icons/path/to/dmi_file.dmi"
	var/icon_path = ""

	if(istype(icon, /atom) || istype(icon, /image) || istype(icon, /mutable_appearance))
		var/atom/atom_icon = icon
		icon = atom_icon.icon
		//atom icons compiled in from 'icons/path/to/dmi_file.dmi' are weird and not really icon objects that you generate with icon().
		//if they're unchanged dmi's then they're stringifiable to "icons/path/to/dmi_file.dmi"

	if(isicon(icon) && isfile(icon))
		//icons compiled in from 'icons/path/to/dmi_file.dmi' at compile time are weird and aren't really /icon objects,
		//but they pass both isicon() and isfile() checks. they're the easiest case since stringifying them gives us the path we want
		var/icon_ref = TGUI_REF(icon)
		var/locate_icon_string = "[locate(icon_ref)]"

		icon_path = locate_icon_string

	else if(isicon(icon) && "[icon]" == "/icon")
		// icon objects generated from icon() at runtime are icons, but they AREN'T files themselves, they represent icon files.
		// if the files they represent are compile time dmi files in the rsc, then the
		// rsc reference returned by fcopy_rsc() will be stringifiable to "icons/path/to/dmi_file.dmi"
		var/rsc_ref = fcopy_rsc(icon)
		var/icon_ref = TGUI_REF(rsc_ref)
		var/icon_path_string = "[locate(icon_ref)]"

		icon_path = icon_path_string

	else if(istext(icon))
		var/rsc_ref = fcopy_rsc(icon)
		//if its the text path of an existing dmi file, the rsc reference returned by fcopy_rsc() will be stringifiable to a dmi path
		var/rsc_ref_ref = TGUI_REF(rsc_ref)
		var/rsc_ref_string = "[locate(rsc_ref_ref)]"

		icon_path = rsc_ref_string

	if(is_valid_dmi_file(icon_path))
		return icon_path

	return FALSE

/// Removes all non-alphanumerics from the text, keep in mind this can lead to id conflicts
/proc/sanitize_css_class_name(name)
	var/static/regex/regex = new(@"[^a-zA-Z0-9]", "g")
	return replacetext(name, regex, "")

/// Returns rustg-parsed metadata for an icon, universal icon, or DMI file, using cached values where possible
/// Returns null if passed object is not a filepath or icon with a valid DMI file
/proc/icon_metadata(file)
	var/static/list/icon_metadata_cache = list()
	if(istype(file, /datum/universal_icon))
		var/datum/universal_icon/u_icon = file
		file = u_icon.icon_file
	var/file_string = "[file]"
	if(!istext(file) && !(isfile(file) && length(file_string)))
		return null
	var/list/cached_metadata = icon_metadata_cache[file_string]
	if(islist(cached_metadata))
		return cached_metadata
	var/list/metadata_result = rustg_dmi_read_metadata(file_string)
	if(!islist(metadata_result) || !length(metadata_result))
		CRASH("Error while reading DMI metadata for path '[file_string]': [metadata_result]")
	else
		icon_metadata_cache[file_string] = metadata_result
		return metadata_result

/// Checks whether a given icon state exists in a given icon file. If `file` and `state` both exist,
/// this will return `TRUE` - otherwise, it will return `FALSE`.
///
/// If you want a stack trace to be output when the given state/file doesn't exist, use
/// `/proc/icon_exists_or_scream()`.
/proc/icon_exists(file, state)
	if(isnull(file) || isnull(state))
		return FALSE //This is common enough that it shouldn't panic, imo.

	if(!istext(file) && (!isfile(file) || !length("[file]")))
		return (state in icon_states(file))

	if(isnull(GLOB.icon_states_cache_lookup[file]))
		compile_icon_states_cache(file)
	return !isnull(GLOB.icon_states_cache_lookup[file][state])

/// Cached, rustg-based alternative to icon_states()
/proc/icon_states_fast(file)
	if(isnull(file))
		return null
	if(!istext(file) && (!isfile(file) || !length("[file]")))
		return icon_states(file)
	if(isnull(GLOB.icon_states_cache[file]))
		compile_icon_states_cache(file)
	return GLOB.icon_states_cache[file]

/proc/compile_icon_states_cache(file)
	GLOB.icon_states_cache[file] = list()
	GLOB.icon_states_cache_lookup[file] = list()
	// Try to use rustg first
	var/list/metadata = icon_metadata(file)
	if(islist(metadata) && islist(metadata["states"]))
		for(var/list/state_data as anything in metadata["states"])
			GLOB.icon_states_cache[file] += state_data["name"]
			GLOB.icon_states_cache_lookup[file][state_data["name"]] = TRUE
	else // Otherwise, we have to use the slower BYOND proc
		for(var/istate in icon_states(file))
			GLOB.icon_states_cache[file] += istate
			GLOB.icon_states_cache_lookup[file][istate] = TRUE

/// Functions the same as `/proc/icon_exists()`, but with the addition of a stack trace if the
/// specified file or state doesn't exist.
///
/// Stack traces will only be output once for each file.
/proc/icon_exists_or_scream(file, state)
	if(icon_exists(file, state))
		return TRUE

	var/static/list/screams = list()
	if(isnull(screams[file]))
		screams[file] = TRUE
		stack_trace("State [state] in file [file] does not exist.")

	return FALSE

/// Returns a list containing the width and height of an icon file
/proc/get_icon_dimensions(icon_path)
	if(istype(icon_path, /datum/universal_icon))
		var/datum/universal_icon/u_icon = icon_path
		icon_path = u_icon.icon_file
	// Icons can be a real file(), a rsc backed file(), a dynamic rsc (dyn.rsc) reference (known as a cache reference in byond docs), or an /icon which is pointing to one of those.
	// Runtime generated dynamic icons are an unbounded concept cache identity wise, the same icon can exist millions of ways and holding them in a list as a key can lead to unbounded memory usage if called often by consumers.
	// Check distinctly that this is something that has this unspecified concept, and thus that we should not cache.
	if(!istext(icon_path) && (!isfile(icon_path) || !length("[icon_path]")))
		var/icon/my_icon = icon(icon_path)
		return list("width" = my_icon.Width(), "height" = my_icon.Height())
	if(isnull(GLOB.icon_dimensions[icon_path]))
		// Used cached icon metadata
		var/list/metadata = icon_metadata(icon_path)
		var/list/result = null
		if(islist(metadata) && isnum(metadata["width"]) && isnum(metadata["height"]))
			result = list("width" = metadata["width"], "height" = metadata["height"])
		// Otherwise, we have to use the slower BYOND proc
		else
			var/icon/my_icon = icon(icon_path)
			result = list("width" = my_icon.Width(), "height" = my_icon.Height())
		GLOB.icon_dimensions[icon_path] = result

	return GLOB.icon_dimensions[icon_path]

/// Returns a list containing the width and height of an icon file, without using rustg for pure function calls
/proc/get_icon_dimensions_pure(icon_path)
	// Icons can be a real file(), a rsc backed file(), a dynamic rsc (dyn.rsc) reference (known as a cache reference in byond docs), or an /icon which is pointing to one of those.
	// Runtime generated dynamic icons are an unbounded concept cache identity wise, the same icon can exist millions of ways and holding them in a list as a key can lead to unbounded memory usage if called often by consumers.
	// Check distinctly that this is something that has this unspecified concept, and thus that we should not cache.
	if(!isfile(icon_path) || !length("[icon_path]"))
		var/icon/my_icon = icon(icon_path)
		return list("width" = my_icon.Width(), "height" = my_icon.Height())
	if(isnull(GLOB.icon_dimensions[icon_path]))
		var/icon/my_icon = icon(icon_path)
		GLOB.icon_dimensions[icon_path] = list("width" = my_icon.Width(), "height" = my_icon.Height())
	return GLOB.icon_dimensions[icon_path]
