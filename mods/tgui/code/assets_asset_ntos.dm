/datum/asset/simple/ntos
	legacy = TRUE
	keep_local_name = TRUE

/datum/asset/simple/ntos/register()
	var/path = "nano/images/modular_computers/"
	for(var/filename in flist(path))
		var/is_directory = copytext(filename, length(filename)) == "/"
		if(is_directory || assets[filename])
			continue
		assets[filename] = fcopy_rsc("[path][filename]")
	return ..()
