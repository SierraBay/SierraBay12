/obj/structure/sign/double/neon_barsign
	// Keep the existing map path while using the standard machinery APC connection.
	parent_type = /obj/machinery
	name = "bar sign"
	desc = "A jumbo-sized LED sign. This one seems to be showing its age."
	icon = 'mods/neon_barsigns/icons/barsigns.dmi'
	icon_state = "Closed"
	anchored = TRUE
	density = FALSE
	layer = ABOVE_WINDOW_LAYER
	w_class = ITEM_SIZE_NORMAL
	init_flags = FLAGS_OFF
	use_power = POWER_USE_OFF
	idle_power_usage = 10
	power_channel = EQUIP
	req_access = list(list("ACCESS_KITCHEN","ACCESS_BAR"))
	/// The chosen display survives a power outage, including a manual "Off".
	var/selected_sign
	var/obj/abstract/neon_barsign_light/right_light
	var/static/list/glow_states
	var/static/list/choices
	/// Icon states that can not be picked with an ID card
	var/static/list/hidden_states = list("on", "empbarsign", "Mess Hall - SEV Torch", "pun-puns-pub", "little_treats")
	/// icon_state = list(display name, examine text, ambient light color or null)
	var/static/list/signs = list(
		"Closed" = list("Closed", "How unfortunate...", "#ff3730"),
		"Off" = list("Off", "It appears to be switched off.", null),
		"on" = list("On", "The lights are on, but there's no picture.", "#ef5add"),
		"empbarsign" = list("EMP'd", "Something has gone very wrong.", "#b1daff"),
		"narsiebistro" = list("Nar'Sie Bistro", "It shows a picture of a large black and red being. Spooky!", "#ff1515"),
		"We Are Open!" = list("We Are Open!", "Come on in!", "#a8f663"),
		"Free Drinks!" = list("Free Drinks!", "Yippee!", "#ffe29c"),
		"Mess Hall - SEV Torch" = list("Mess Hall - SEV Torch", "It appears to be a red haired monk wearing a cheese costume, swinging a hoop around their thighs, holding two torches, inviting you into the mess hall.", "#ffc965"),
		"Information Action Ratio" = list("Information Action Ratio", "It's the place to go!", "#fbe69c"),
		"Three Starboard" = list("Three Starboard", "It says 'Three Starboard' alongside a crude rendition of the SEV Torch- who makes this stuff?", "#ffe6b0"),
		"Dragons Hoard" = list("Dragons Hoard", "It says 'DRAGONS HOARD'. What cunning adventurer shall swipe the hoard for themselves?", "#ffbc26"),
		"The Clowns Head" = list("The Clowns Head", "A rather catching portrait of what you can only presume to be the idea of a madman... A Clown Queen...", "#f183fa"),
		"The Cranky Goldfish" = list("The Cranky Goldfish", "A crank-powered fish! Why hadn't you thought of that...", "#ff9b35"),
		"The Cat Caller" = list("The Cat Caller", "An adorable neon kitty to brighten up your day.", "#ff6936"),
		"The Diplomatic Resolution" = list("The Diplomatic Resolution", "Here's hoping they can talk it out over beer...", "#9fdaef"),
		"The Meta Game" = list("The Meta Game", "Big Brain Plays.", "#ee55fc"),
		"Bless This Mess" = list("Bless This Mess", "It fills you with a snuggly wuggly sense of warmth and comfort.", "#ffddc6"),
		"The Grey Tide" = list("The Grey Tide", null, "#d6e0ed"),
		"Officer Beersky" = list("Officer Beersky", null, "#22ef85"),
		"The Redshirt" = list("The Redshirt", "Mmm... Donuts...", "#ff394d"),
		"The Harmedbaton" = list("The Harmedbaton", null, "#ff7a4d"),
		"The Drunk Carp" = list("The Drunk Carp", null, "#bb68ff"),
		"Meow Mix" = list("Meow Mix", null, "#fca432"),
		"Mead Bay" = list("Mead Bay", null, "#ffcb86"),
		"The Singulo" = list("The Singulo", "You spin me right 'round, baby right 'round.", "#cf31ff"),
		"slipperyshots" = list("Slippery Shots", "Slippery slope to drunkenness with our shots!", "#70df00"),
		"scotchservinwill" = list("Scotch Servin Willy's", "Willy sure moved up in the world from clown to bartender.", "#fee4bf"),
		"thebark" = list("The Bark", "Ian's bar of choice.", "#f7a604"),
		"thecavern" = list("The Cavern", "Fine drinks while listening to some fine tunes.", "#23eb19"),
		"theouterspess" = list("The Outer Spess", "This bar isn't actually located in outer space.", "#30f3cc"),
		"syndibarsign" = list("Syndi Cat", "Syndicate or die.", "#ff243b"),
		"thenest" = list("The Nest", "A good place to retire for a drink after a long night of crime fighting.", "#8b88f5"),
		"emergencyrumparty" = list("The Emergency Rum Party", "Recently relicensed after a long closure.", "#ff2139"),
		"theshaken" = list("The Shaken", "This establishment does not serve stirred drinks.", "#f4e589"),
		"thealenath" = list("The Ale' Nath", "All right, buddy. I think you've had EI NATH. Time to get a cab.", "#f64936"),
		"the_lightbulb" = list("The Lightbulb", "A cafe popular among moths and moffs. Once shut down for a week after the bartender used mothballs to protect her spare uniforms.", "#faff82"),
		"goose" = list("The Loose Goose", "Drink till you puke and/or break the laws of reality!", "#28df59"),
		"chalkboard_menu" = list("Coffee Menu", "85 thalers for a iced lactose-free caramel frappe?! Who buys that?!", null),
		"orangejuice" = list("Oranges' Juicery", "For those who wish to be optimally tactful to the non-alcoholic population.", "#ff931f"),
		"le_cafe_silencieux" = list("Le Cafe Silencieux", "...", "#f9edff"),
		"the-assembly-line" = list("The Assembly Line", "Where every drink is masterfully crafted with industrial efficiency!", "#dce4ff"),
		"cult-cove" = list("Cult Cove", "Nar'Sie's favourite retreat.", "#ff3030"),
		"neon-flamingo" = list("Neon Flamingo", "A bus for all but the flamboyantly challenged.", "#ff40d0"),
		"slowdive" = list("Slowdive", "First stop out of hell, last stop before heaven.", "#ff4e32"),
		"the-red-mons" = list("The Red Mons", "Drinks from the Red Planet.", "#ff4636"),
		"the-wizard" = list("The Wizard", "Magical mixes.", "#688fff"),
		"doctors-orders" = list("Doctor's Orders", "For over-the-counter painkillers.", "#91dcff"),
		"rock-bottom" = list("Rock Bottom", "When it feels like you're stuck in a pit, might as well have a drink.", "#ff9e43"),
		"cold-ones" = list("Cold Ones", "That's what they call the yogurt effect.", "#b4ff31"),
		"alohasnackbar" = list("The Aloha Snackbar", "A tasteful, inoffensive tiki bar sign.", null),
		"robustacafe" = list("The Robusta Cafe", "Holder of the 'Most Lethal Barfights' record 5 years uncontested.", "#f783a4"),
		"pun-puns-pub" = list("Punpun's Pub", "After everything he's been through? I'd want to be near booze too.", "#a2baff"),
		"little_treats" = list("Little Treats Tea Room", "A delightfully relaxing tearoom for all the fancy lads in the cosmos.", "#ffc29e")
	)


/obj/structure/sign/double/neon_barsign/Initialize()
	selected_sign = icon_state
	. = ..()
	RegisterSignal(src, COMSIG_MOVABLE_MOVED, PROC_REF(update_sign_lighting))
	update_icon()


/obj/structure/sign/double/neon_barsign/Destroy()
	QDEL_NULL(right_light)
	return ..()


/obj/structure/sign/double/neon_barsign/emp_act(severity)
	. = ..()
	if (!use_power || inoperable())
		return
	set_stat(MACHINE_STAT_EMPED, TRUE)
	update_icon()


/obj/structure/sign/double/neon_barsign/power_change()
	. = ..()
	// Reset on power loss even if power returns before the queued icon update.
	if (!is_powered())
		set_stat(MACHINE_STAT_EMPED, FALSE)


/obj/structure/sign/double/neon_barsign/on_update_icon()
	ClearOverlays()
	update_use_power(selected_sign == "Off" ? POWER_USE_OFF : POWER_USE_IDLE)
	if (!use_power || inoperable())
		icon_state = "Off"
	else if (GET_FLAGS(stat, MACHINE_STAT_EMPED))
		icon_state = "empbarsign"
	else
		icon_state = selected_sign
	update_sign_lighting()
	if (icon_state == "Off")
		return
	if (!glow_states)
		glow_states = list()
		for (var/state in icon_states(icon))
			glow_states[state] = TRUE
	var/glow_state = "[icon_state]-glow"
	if (glow_states[glow_state])
		AddOverlays(list(
			overlay_image(icon, glow_state, plane = EFFECTS_ABOVE_LIGHTING_PLANE, layer = ABOVE_LIGHTING_LAYER),
			overlay_image(icon, glow_state, plane = LIGHTING_LAMPS_PLANE)
		))


/obj/structure/sign/double/neon_barsign/proc/update_sign_lighting()
	SIGNAL_HANDLER
	var/list/sign = signs[icon_state]
	if (!sign || !sign[3] || !isturf(loc))
		set_light(0)
		QDEL_NULL(right_light)
		return

	// Split the holomap's 0.8 light power across the two tiles of the 64x32 sign.
	set_light(2, 0.4, sign[3])
	var/turf/right_turf = get_step(src, EAST)
	if (!right_turf)
		QDEL_NULL(right_light)
		return
	if (QDELETED(right_light))
		right_light = new(right_turf)
	else if (right_light.loc != right_turf)
		right_light.forceMove(right_turf)
	right_light.light_offset_x = pixel_x
	right_light.light_offset_y = pixel_y
	right_light.set_light(light_range, light_power, light_color)


/obj/abstract/neon_barsign_light
	name = "bar sign light"
	anchored = TRUE
	simulated = FALSE
	invisibility = INVISIBILITY_ABSTRACT


/obj/structure/sign/double/neon_barsign/examine(mob/user)
	. = ..()
	var/list/sign = signs[icon_state]
	if (!sign)
		return
	if (sign[2])
		to_chat(user, sign[2])
	else
		to_chat(user, "It says '[sign[1]]'.")


/obj/structure/sign/double/neon_barsign/use_tool(obj/item/tool, mob/user, list/click_params)
	if (isScrewdriver(tool))
		USE_FEEDBACK_FAILURE("\The [src] cannot be removed.")
		return TRUE
	var/obj/item/card/id/id = tool.GetIdCard()
	if (istype(id))
		if (inoperable())
			USE_FEEDBACK_FAILURE("\The [src] does not respond.")
			return TRUE
		var/id_name = GET_ID_NAME(id, tool)
		if (!check_access(id))
			USE_FEEDBACK_ID_CARD_DENIED(src, id_name)
			return TRUE
		if (!choices)
			choices = list()
			for (var/state in signs)
				if (!(state in hidden_states))
					choices[signs[state][1]] = state
		var/input = input(user, "What would you like to change the barsign to?") as null|anything in choices
		if (!input || choices[input] == icon_state || !user.use_sanity_check(src, tool) || inoperable())
			return TRUE
		set_stat(MACHINE_STAT_EMPED, FALSE)
		selected_sign = choices[input]
		update_icon()
		user.visible_message(
			SPAN_NOTICE("\The [user] updates \the [src]'s display with \a [tool]."),
			SPAN_NOTICE("You update \the [src]'s display with [id_name].")
		)
		return TRUE
	return ..()


/datum/codex_entry/neon_barsign
	associated_paths = list(/obj/structure/sign/double/neon_barsign)
	mechanics_text = "If your ID has bar access, you may swipe it on this sign to alter its display."
