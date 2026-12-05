/// Generate a filename for this asset
/// The same asset will always lead to the same asset name
/// (Generated names do not include file extention.)
/proc/generate_asset_name(file)
	return "asset.[md5(fcopy_rsc(file))]"

/proc/log_asset(message)
	log_debug(message)

/proc/get_icon_dimensions(icon/source)
	var/icon/asset_icon = isicon(source) ? source : icon(source)
	return list("width" = asset_icon.Width(), "height" = asset_icon.Height())

/proc/icon_exists(icon/source, icon_state)
	return icon_state in icon_states(source)
