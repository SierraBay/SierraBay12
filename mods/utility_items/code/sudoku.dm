/datum/computer_file/program/sudoku
	filename = "sudoku"
	filedesc = "Sudoku"
	program_icon_state = "game"
	program_menu_icon = "script"
	extended_desc = "A game of numbers, logic, and deduction. Popular for centuries to keep the mind sharp."
	size = 5
	requires_ntnet = FALSE
	available_on_ntnet = TRUE
	nanomodule_path = /datum/nano_module/program/sudoku/
	usage_flags = PROGRAM_ALL

/datum/nano_module/program/sudoku
	var/list/grid = null
	var/list/solution = list()
	var/cheated = 0
	var/message = ""
	var/list/clues = list("Easy" = 36, "Medium" = 31, "Hard" = 26, "Robust" = 17)
	var/wongame = FALSE
	var/newdifficulty = "Easy"
	var/collapse = FALSE

	available_to_ai = TRUE

/datum/nano_module/program/sudoku/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/datum/nano_module/program/sudoku/tgui_interact(mob/user, datum/tgui/ui)
	if(!grid)
		create_grid()
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosSudoku", "Sudoku")
		ui.open()

/datum/nano_module/program/sudoku/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	if(!grid)
		create_grid()

	var/list/serialized_grid = list()
	for(var/list/cell as anything in grid)
		serialized_grid += list(list(
			"index" = cell["index"],
			"row" = cell["row"],
			"column" = cell["column"],
			"value" = cell["value"],
			"static" = !!cell["static"],
			"highlight" = !!cell["highlight"],
		))

	data["grid"] = serialized_grid
	data["collapse"] = !!collapse
	data["message"] = message
	data["difficulty"] = newdifficulty
	data["hints_used"] = cheated
	data["won"] = !!wongame
	return data

/datum/nano_module/program/sudoku/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE

	if(!grid)
		create_grid()

	switch(action)
		if("set_cell")
			var/index = text2num(params["index"])
			if(!isnum(index) || index != round(index) || index < 1 || index > 81)
				return FALSE
			var/list/cell = grid[index]
			if(cell["static"])
				return FALSE
			var/raw_value = params["value"]
			var/normalized = normalize_cell_value(raw_value)
			if(isnull(normalized))
				return FALSE
			if(cell["value"] != normalized)
				cell["value"] = normalized
				cell["highlight"] = FALSE
				wongame = FALSE
			return TRUE
		if("check")
			check_validity(ui?.user)
			return TRUE
		if("hint")
			solver(1, ui?.user)
			return TRUE
		if("solve")
			solver(81, ui?.user)
			return TRUE
		if("clear")
			clear_grid(FALSE)
			message = "Board reset to starting clues."
			return TRUE
		if("purge")
			clear_grid(TRUE)
			message = "Board cleared."
			return TRUE
		if("difficulty")
			var/selected = params["difficulty"]
			if(!istext(selected) || !(selected in clues))
				return FALSE
			newdifficulty = selected
			return TRUE
		if("newgame")
			generate_puzzle(clues[newdifficulty])
			message = "Generated a new [newdifficulty] puzzle."
			return TRUE
		if("collapse")
			collapse = !collapse
			return TRUE

	return FALSE

/datum/nano_module/program/sudoku/proc/normalize_cell_value(raw_value)
	if(isnull(raw_value) || raw_value == "")
		return ""
	var/num_val = text2num("[raw_value]")
	if(!isnum(num_val) || num_val != round(num_val) || num_val < 1 || num_val > 9)
		return null
	return "[num_val]"

/datum/nano_module/program/sudoku/proc/create_grid()
	if(grid)
		grid.Cut()
	grid = list()

	var/index = 1
	for(var/row in 1 to 9)
		for(var/column in 1 to 9)
			var/list/cell = list(
				"value" = "",
				"row" = row,
				"column" = column,
				"index" = index,
				"static" = FALSE,
				"highlight" = FALSE,
			)
			grid += list(cell)
			index++

	generate_puzzle(clues[newdifficulty])

/datum/nano_module/program/sudoku/proc/clear_grid(full = FALSE)
	for(var/list/cell as anything in grid)
		if(full || !cell["static"])
			cell["value"] = ""
			cell["static"] = FALSE
			cell["highlight"] = FALSE
		else
			cell["highlight"] = FALSE
	wongame = FALSE
	if(full)
		cheated = 0

/datum/nano_module/program/sudoku/proc/shuffle_list(list/items)
	var/list/result = items.Copy()
	var/count = length(result)
	for(var/i in count to 2 step -1)
		var/j = rand(1, i)
		var/temp = result[i]
		result[i] = result[j]
		result[j] = temp
	return result

/datum/nano_module/program/sudoku/proc/generate_puzzle(clue_count = 36)
	clear_grid(TRUE)
	solution = list()

	var/list/digits = shuffle_list(list(1, 2, 3, 4, 5, 6, 7, 8, 9))
	var/list/row_bands = shuffle_list(list(0, 1, 2))
	var/list/col_stacks = shuffle_list(list(0, 1, 2))

	var/list/rows = list()
	for(var/band in row_bands)
		var/list/inner = shuffle_list(list(0, 1, 2))
		for(var/offset in inner)
			rows += band * 3 + offset

	var/list/cols = list()
	for(var/stack in col_stacks)
		var/list/inner = shuffle_list(list(0, 1, 2))
		for(var/offset in inner)
			cols += stack * 3 + offset

	var/index = 1
	for(var/r in rows)
		for(var/c in cols)
			var/base = ((r * 3 + round(r / 3) + c) % 9) + 1
			var/val = "[digits[base]]"
			var/list/cell = grid[index]
			cell["value"] = val
			cell["static"] = TRUE
			cell["highlight"] = FALSE
			solution += val
			index++

	var/safe_clues = clamp(clue_count, 1, 81)
	var/to_remove = 81 - safe_clues
	var/list/indices = list()
	for(var/i in 1 to 81)
		indices += i
	while(to_remove > 0)
		var/pick_index = pick_n_take(indices)
		var/list/cell = grid[pick_index]
		cell["value"] = ""
		cell["static"] = FALSE
		to_remove--

	cheated = 0
	wongame = FALSE

/datum/nano_module/program/sudoku/proc/get_group_values(index, mode)
	var/list/tile = grid[index]
	var/row = tile["row"]
	var/col = tile["column"]
	var/list/values = list()

	switch(mode)
		if("row")
			var/start = (row - 1) * 9 + 1
			for(var/i in start to start + 8)
				if(i == index)
					continue
				var/list/other = grid[i]
				values += other["value"]
		if("column")
			for(var/r in 0 to 8)
				var/i = col + r * 9
				if(i == index)
					continue
				var/list/other = grid[i]
				values += other["value"]
		if("box")
			var/box_row = round((row - 1) / 3) * 3 + 1
			var/box_col = round((col - 1) / 3) * 3 + 1
			for(var/r in box_row to box_row + 2)
				for(var/c in box_col to box_col + 2)
					var/i = (r - 1) * 9 + c
					if(i == index)
						continue
					var/list/other = grid[i]
					values += other["value"]

	return values

/datum/nano_module/program/sudoku/proc/check_validity(mob/user)
	. = 0
	var/empty = 0
	var/conflict = 0

	for(var/list/tile as anything in grid)
		if(tile["static"])
			continue
		var/v = tile["value"]
		var/i = tile["index"]
		if(!v)
			empty++
			continue

		if((v in get_group_values(i, "row")) || (v in get_group_values(i, "column")) || (v in get_group_values(i, "box")))
			conflict = i
			break

	if(conflict)
		message = "Error: Invalid tile found! The problem is highlighted."
		highlight(list(conflict))
		return conflict

	if(empty > 0)
		message = "Everything looks fine so far! You have [empty] tiles left to fill."
		highlight(null)
		return 0

	message = "Congratulations! You win the game!"
	highlight(null)
	if(!wongame && user)
		playsound(get_turf(user), 'mods/utility_items/sounds/magic_light.ogg', 50, 1)
	wongame = TRUE
	return -1

/datum/nano_module/program/sudoku/proc/solver(steps = 81, mob/user)
	if(check_validity(user) != 0)
		return

	var/list/empty_tiles = list()
	for(var/list/tile as anything in grid)
		if(!tile["value"])
			empty_tiles += tile["index"]

	if(!length(empty_tiles))
		return

	var/last_revealed = 0
	var/remaining = steps
	while(remaining > 0 && length(empty_tiles))
		var/i = pick_n_take(empty_tiles)
		var/list/tile = grid[i]
		tile["value"] = solution[i]
		tile["static"] = TRUE
		last_revealed = i
		cheated++
		remaining--

	if(last_revealed)
		message = "A tile has been revealed for you. You've now had [cheated] hints."
		highlight(list(last_revealed))

/datum/nano_module/program/sudoku/proc/highlight(list/indices)
	for(var/list/tile as anything in grid)
		tile["highlight"] = (length(indices) && (tile["index"] in indices)) ? TRUE : FALSE
