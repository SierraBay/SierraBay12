/proc/NewStutter(phrase,stunned)
	// [SIERRA-EDIT] - Stutter only on the words between the tags
	// phrase = html_decode(phrase) // SIERRA-EDIT - ORIGINAL
	// var/list/split_phrase = splittext(phrase," ") //Split it up into words. // SIERRA-EDIT - ORIGINAL
	// var/list/unstuttered_words = split_phrase.Copy() // SIERRA-EDIT - ORIGINAL
	var/static/regex/speakable = new(@"[^ -/:-@\[-`{-~]") // Anything besides spaces and ASCII punctuation
	var/list/split_phrase = list()
	var/list/unstuttered_words = list() // Positions of the words in split_phrase
	var/list/parts = split_html_tags(phrase)
	for(var/n in 1 to length(parts))
		if(n % 2)
			for(var/piece in splittext(parts[n], " ", 1, 0, TRUE))
				split_phrase += piece
				if(speakable.Find(html_decode(piece)))
					unstuttered_words += length(split_phrase)
		else
			split_phrase += parts[n]
	// [/SIERRA-EDIT]
	var/i = rand(1,3)
	if(stunned) i = length(split_phrase)
	for(,i > 0,i--) //Pick a few words to stutter on.

		if (!length(unstuttered_words))
			break
		// [SIERRA-EDIT] - Words can repeat, so pick a position
		// var/word = pick(unstuttered_words) // SIERRA-EDIT - ORIGINAL
		// unstuttered_words -= word //Remove from unstuttered words so we don't stutter it again. // SIERRA-EDIT - ORIGINAL
		// var/index = split_phrase.Find(word) //Find the word in the split phrase so we can replace it. // SIERRA-EDIT - ORIGINAL
		var/index = pick(unstuttered_words)
		unstuttered_words -= index
		var/word = html_decode(split_phrase[index])
		// [/SIERRA-EDIT]

		//Search for dipthongs (two letters that make one sound.)
		var/first_sound = copytext_char(word,1,3)
		var/first_letter = copytext_char(word,1,2)
		if(lowertext(first_sound) in list("ch","th","sh"))
			first_letter = first_sound

		//Repeat the first letter to create a stutter.
		var/rnum = rand(1,3)
		switch(rnum)
			if(1)
				word = "[first_letter]-[word]"
			if(2)
				word = "[first_letter]-[first_letter]-[word]"
			if(3)
				word = "[first_letter]-[word]"

		// [SIERRA-EDIT]
		// split_phrase[index] = word // SIERRA-EDIT - ORIGINAL
		split_phrase[index] = html_encode(word)
		// [/SIERRA-EDIT]

	// [SIERRA-EDIT] - sanitize() would turn the tags into text
	// return sanitize(jointext(split_phrase," ")) // SIERRA-EDIT - ORIGINAL
	return jointext(split_phrase, "")
	// [/SIERRA-EDIT]

/proc/Stagger(mob/M,d) //Technically not a filter, but it relates to drunkenness.
	step(M, pick(d,turn(d,90),turn(d,-90)))

/proc/Ellipsis(original_msg, chance = 50)
	if(chance <= 0) return "..."
	if(chance >= 100) return original_msg

	var/list/words = splittext(original_msg," ")
	var/list/new_words = list()

	var/new_msg = ""

	for(var/w in words)
		if(prob(chance))
			new_words += "..."
		else
			new_words += w

	new_msg = jointext(new_words," ")

	return new_msg
/*
RadioChat Filter.
args:
message - returns a distorted version of this
distortion_chance - the chance of a filter being applied to each character.
distortion_speed - multiplier for the chance increase.
distortion - starting distortion.
english_only - whether to use traditional english letters only (for use in NanoUI)
*/
/proc/RadioChat(mob/living/user, message, distortion_chance = 60, distortion_speed = 1, distortion = 1, english_only = 0)
	var/datum/language/language
	if(user)
		language = user.get_default_language()
	// [SIERRA-EDIT] - Distort only the text between the tags
	// message = html_decode(message) // SIERRA-EDIT - ORIGINAL
	var/list/parts = split_html_tags(message)
	var/list/tags = list()
	var/list/tag_positions = list()
	var/position = 0
	for(var/i in 1 to length(parts))
		if(i % 2)
			parts[i] = html_decode(parts[i])
			position += length_char(parts[i])
		else
			tags += parts[i]
			tag_positions += position
			parts[i] = ""
	message = jointext(parts, "")
	var/next_tag = 1
	// var/new_message = "" // SIERRA-EDIT - ORIGINAL
	var/list/new_message = list()
	// [/SIERRA-EDIT]
	var/input_size = length(message)
	var/lentext = 0
	if(input_size < 20) // Short messages get distorted too. Bit hacksy.
		distortion += (20-input_size)/2
	while(lentext <= input_size)
		// [SIERRA-ADD]
		while(next_tag <= length(tags) && tag_positions[next_tag] < lentext)
			new_message += tags[next_tag++]
		// [/SIERRA-ADD]
		var/newletter=copytext_char(message, lentext, lentext+1)
		if(!prob(distortion_chance))
			// [SIERRA-EDIT]
			// new_message += newletter // SIERRA-EDIT - ORIGINAL
			new_message += html_encode(newletter)
			// [/SIERRA-EDIT]
			lentext += 1
			continue
		if(newletter != " ")
			if(prob(0.08 * distortion)) // Major cutout
				newletter = "*zzzt*"
				lentext += rand(1, (length(message) - lentext)) // Skip some characters
				distortion += 1 * distortion_speed
			else if(prob(0.8 * distortion)) // Minor cut out
				if(prob(25))
					newletter = ".."
				else if(prob(25))
					newletter = " "
				else
					newletter = ""
				distortion += 0.25 * distortion_speed
			else if(prob(2 * distortion)) // Mishearing
				if(language && language.syllables && prob(50))
					newletter = pick(language.syllables)
				else
					newletter =	pick("a","e","i","o","u")
				distortion += 0.25 * distortion_speed
			else if(prob(1.5 * distortion)) // Mishearing
				if(language && prob(50))
					if(language.syllables)
						newletter = pick (language.syllables)
					else
						newletter = "*"
				else
					if(english_only)
						newletter += "*"
					else
						newletter = pick("ø", "ð", "%", "æ", "µ")
				distortion += 0.5 * distortion_speed
			else if(prob(0.75 * distortion)) // Incomprehensible
				newletter = pick("<", ">", "!", "$", "%", "^", "&", "*", "~", "#")
				distortion += 0.75 * distortion_speed
			else if(prob(0.05 * distortion)) // Total cut out
				if(!english_only)
					newletter = "|w¡¼b»%> -BZZT-"
				else
					newletter = "srgt%$hjc< -BZZT-"
				// [SIERRA-EDIT]
				// new_message += newletter // SIERRA-EDIT - ORIGINAL
				new_message += html_encode(newletter)
				// [/SIERRA-EDIT]
				break
			else if(prob(2.5 * distortion)) // Sound distortion. Still recognisable, mostly.
				switch(lowertext(newletter))
					if("s")
						newletter = "$"
					if("e")
						newletter = "£"
					if("w")
						newletter = "ø"
					if("y")
						newletter = "¡"
					if("x")
						newletter = "æ"
					if("u")
						newletter = "µ"
		else
			if(prob(0.2 * distortion))
				newletter = " *crackle* "
				distortion += 0.25 * distortion_speed
		if(prob(20))
			capitalize(newletter)
		// [SIERRA-EDIT]
		// new_message += newletter // SIERRA-EDIT - ORIGINAL
		new_message += html_encode(newletter)
		// [/SIERRA-EDIT]
		lentext += 1
	// [SIERRA-EDIT] - Tags left after a cutout, so everything opened gets closed
	// return new_message // SIERRA-EDIT - ORIGINAL
	while(next_tag <= length(tags))
		new_message += tags[next_tag++]
	return jointext(new_message, "")
	// [/SIERRA-EDIT]
