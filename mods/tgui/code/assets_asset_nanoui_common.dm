/datum/asset/simple/nanoui_common
	legacy = TRUE
	keep_local_name = TRUE
	var/list/asset_dirs = list(
		"nano/css/",
		"nano/images/",
		"nano/images/status_icons/",
		"nano/images/modular_computers/",
		"nano/js/"
	)

/datum/asset/simple/nanoui_common/register()
	for (var/path in asset_dirs)
		for(var/filename in flist(path))
			var/is_directory = copytext(filename, length(filename)) == "/"
			if(is_directory || assets[filename])
				continue

			assets[filename] = fcopy_rsc("[path][filename]")

	. = ..()
