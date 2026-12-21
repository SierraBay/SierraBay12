/obj/structure/sign/double/neon_barsign
	name = "bar sign"
	desc = "A jumbo-sized LED sign. This one seems to be showing its age."
	icon = 'mods/neon_barsigns/icons/barsigns.dmi'
	icon_state = "Closed"
	anchored = TRUE
	req_access = list(list(access_bar, access_kitchen))
	var/static/list/glow_states
	var/static/list/choices
	/// Icon states that can not be picked with an ID card
	var/static/list/hidden_states = list("on", "Mess Hall - SEV Torch", "pun-puns-pub", "little_treats")
	/// icon_state = list(display name, examine text)
	var/static/list/signs = list(
		"Closed" = list("Closed", "How unfortunate..."),
		"Off" = list("Off", "It appears to be switched off."),
		"on" = list("On", "The lights are on, but there's no picture."),
		"narsiebistro" = list("Nar'Sie Bistro", "It shows a picture of a large black and red being. Spooky!"),
		"We Are Open!" = list("We Are Open!", "Come on in!"),
		"Free Drinks!" = list("Free Drinks!", "Yippee!"),
		"Mess Hall - SEV Torch" = list("Mess Hall - SEV Torch", "It appears to be a red haired monk wearing a cheese costume, swinging a hoop around their thighs, holding two torches, inviting you into the mess hall."),
		"Information Action Ratio" = list("Information Action Ratio", "It's the place to go!"),
		"Three Starboard" = list("Three Starboard", "It says 'Three Starboard' alongside a crude rendition of the SEV Torch- who makes this stuff?"),
		"Dragons Hoard" = list("Dragons Hoard", "It says 'DRAGONS HOARD'. What cunning adventurer shall swipe the hoard for themselves?"),
		"The Clowns Head" = list("The Clowns Head", "A rather catching portrait of what you can only presume to be the idea of a madman... A Clown Queen..."),
		"The Cranky Goldfish" = list("The Cranky Goldfish", "A crank-powered fish! Why hadn't you thought of that..."),
		"The Cat Caller" = list("The Cat Caller", "An adorable neon kitty to brighten up your day."),
		"The Diplomatic Resolution" = list("The Diplomatic Resolution", "Here's hoping they can talk it out over beer..."),
		"The Meta Game" = list("The Meta Game", "Big Brain Plays."),
		"Bless This Mess" = list("Bless This Mess", "It fills you with a snuggly wuggly sense of warmth and comfort."),
		"The Grey Tide" = list("The Grey Tide", null),
		"Officer Beersky" = list("Officer Beersky", null),
		"The Redshirt" = list("The Redshirt", "Mmm... Donuts..."),
		"The Harmedbaton" = list("The Harmedbaton", null),
		"The Drunk Carp" = list("The Drunk Carp", null),
		"Meow Mix" = list("Meow Mix", null),
		"Mead Bay" = list("Mead Bay", null),
		"The Singulo" = list("The Singulo", "You spin me right 'round, baby right 'round."),
		"slipperyshots" = list("Slippery Shots", "Slippery slope to drunkenness with our shots!"),
		"scotchservinwill" = list("Scotch Servin Willy's", "Willy sure moved up in the world from clown to bartender."),
		"thebark" = list("The Bark", "Ian's bar of choice."),
		"thecavern" = list("The Cavern", "Fine drinks while listening to some fine tunes."),
		"theouterspess" = list("The Outer Spess", "This bar isn't actually located in outer space."),
		"syndibarsign" = list("Syndi Cat", "Syndicate or die."),
		"thenest" = list("The Nest", "A good place to retire for a drink after a long night of crime fighting."),
		"emergencyrumparty" = list("The Emergency Rum Party", "Recently relicensed after a long closure."),
		"theshaken" = list("The Shaken", "This establishment does not serve stirred drinks."),
		"thealenath" = list("The Ale' Nath", "All right, buddy. I think you've had EI NATH. Time to get a cab."),
		"the_lightbulb" = list("The Lightbulb", "A cafe popular among moths and moffs. Once shut down for a week after the bartender used mothballs to protect her spare uniforms."),
		"goose" = list("The Loose Goose", "Drink till you puke and/or break the laws of reality!"),
		"chalkboard_menu" = list("Coffee Menu", "85 thalers for a iced lactose-free caramel frappe?! Who buys that?!"),
		"orangejuice" = list("Oranges' Juicery", "For those who wish to be optimally tactful to the non-alcoholic population."),
		"le_cafe_silencieux" = list("Le Cafe Silencieux", "..."),
		"the-assembly-line" = list("The Assembly Line", "Where every drink is masterfully crafted with industrial efficiency!"),
		"cult-cove" = list("Cult Cove", "Nar'Sie's favourite retreat."),
		"neon-flamingo" = list("Neon Flamingo", "A bus for all but the flamboyantly challenged."),
		"slowdive" = list("Slowdive", "First stop out of hell, last stop before heaven."),
		"the-red-mons" = list("The Red Mons", "Drinks from the Red Planet."),
		"the-wizard" = list("The Wizard", "Magical mixes."),
		"doctors-orders" = list("Doctor's Orders", "For over-the-counter painkillers."),
		"rock-bottom" = list("Rock Bottom", "When it feels like you're stuck in a pit, might as well have a drink."),
		"cold-ones" = list("Cold Ones", "That's what they call the yogurt effect."),
		"alohasnackbar" = list("The Aloha Snackbar", "A tasteful, inoffensive tiki bar sign."),
		"robustacafe" = list("The Robusta Cafe", "Holder of the 'Most Lethal Barfights' record 5 years uncontested."),
		"pun-puns-pub" = list("Punpun's Pub", "After everything he's been through? I'd want to be near booze too."),
		"little_treats" = list("Little Treats Tea Room", "A delightfully relaxing tearoom for all the fancy lads in the cosmos.")
	)


/obj/structure/sign/double/neon_barsign/Initialize()
	. = ..()
	update_icon()


/obj/structure/sign/double/neon_barsign/on_update_icon()
	ClearOverlays()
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
	var/obj/item/card/id/id = tool.GetIdCard()
	if (istype(id))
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
		if (!input || choices[input] == icon_state || !user.use_sanity_check(src, tool))
			return TRUE
		icon_state = choices[input]
		update_icon()
		user.visible_message(
			SPAN_NOTICE("\The [user] updates \the [src]'s display with \a [tool]."),
			SPAN_NOTICE("You update \the [src]'s display with [id_name].")
		)
		return TRUE
	return ..()


/datum/codex_entry/neon_barsign
	associated_paths = list(/obj/structure/sign/double/neon_barsign)
	mechanics_text = "If your ID has bar or kitchen access, you may swipe it on this sign to alter its display."
