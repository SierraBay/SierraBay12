// Electrochromic windoors and glass airlocks, toggled by /obj/machinery/button/windowtint (tint_id)

#define WINDOOR_COLOR_TINTED "#545d68"
#define AIRLOCK_GLASS_COLOR_TINTED "#3d4654"

/obj/machinery/door
	var/polarized = FALSE
	/// Matched against the button id; empty listens to any button in range
	var/tint_id
	var/tinted = FALSE

/obj/machinery/door/proc/can_polarize()
	return FALSE

/obj/machinery/door/proc/toggle_tint()
	if (!polarized || !can_polarize())
		return
	tinted = !tinted
	update_tint_appearance()
	update_tint_opacity()

/obj/machinery/door/proc/update_tint_appearance()
	return

/obj/machinery/door/proc/update_tint_opacity()
	var/new_opacity = tinted && density
	set_opacity(new_opacity)
	if (width > 1)
		set_fillers_opacity(new_opacity)

/obj/machinery/door/set_density(new_density)
	. = ..()
	if (polarized && can_polarize())
		update_tint_opacity()

/obj/machinery/door/examine(mob/user)
	. = ..()
	if (polarized && can_polarize())
		to_chat(user, SPAN_NOTICE("It appears to be wired for electrochromic tinting."))

/obj/machinery/button/windowtint/activate()
	if (!operating)
		for (var/obj/machinery/door/door in range(src, range))
			if (door.polarized && (door.tint_id == id || !door.tint_id))
				door.toggle_tint()
	..()

/obj/machinery/door/window/can_polarize()
	return TRUE

/obj/machinery/door/window/update_tint_appearance()
	animate(src, color = tinted ? WINDOOR_COLOR_TINTED : (initial(color) || COLOR_WHITE), time = 5)

/obj/machinery/door/window/use_tool(obj/item/tool, mob/living/user, list/click_params)
	// Cable Coil - Polarize windoor
	if (isCoil(tool))
		if (polarized)
			USE_FEEDBACK_FAILURE("\The [src] is already polarized.")
			return TRUE
		var/obj/item/stack/cable_coil/cable = tool
		if (!cable.use(1))
			USE_FEEDBACK_STACK_NOT_ENOUGH(cable, 1, "to wire and polarize \the [src].")
			return TRUE
		playsound(src, 'sound/effects/sparks1.ogg', 50, TRUE)
		polarized = TRUE
		user.visible_message(
			SPAN_NOTICE("\The [user] wires and polarizes \the [src] with \a [tool]."),
			SPAN_NOTICE("You wire and polarize \the [src] with \the [tool].")
		)
		return TRUE

	// Multitool - Set polarization ID
	if (isMultitool(tool) && polarized)
		var/input = input(user, "What ID would you like to set this door to?", "[src] - Polarization ID", tint_id) as null|text
		input = sanitizeSafe(input, MAX_NAME_LEN)
		if (!input || input == tint_id || !user.use_sanity_check(src, tool))
			return TRUE
		tint_id = input
		user.visible_message(
			SPAN_NOTICE("\The [user] configures \the [src] with \a [tool]."),
			SPAN_NOTICE("You set \the [src]'s polarization ID to '[tint_id]' with \the [tool].")
		)
		return TRUE

	// Wirecutters - Remove wiring
	if (isWirecutter(tool) && polarized)
		if (tinted)
			toggle_tint()
		new /obj/item/stack/cable_coil(user.loc, 1)
		polarized = FALSE
		tint_id = null
		playsound(src, 'sound/items/Wirecutter.ogg', 50, TRUE)
		user.visible_message(
			SPAN_NOTICE("\The [user] cuts \the [src]'s wiring with \a [tool]."),
			SPAN_NOTICE("You cut \the [src]'s wiring with \the [tool].")
		)
		return TRUE

	return ..()

/// Same duration as the window tint animation
#define AIRLOCK_TINT_FADE_TIME 5

/// Glass layer shown through an airlock's vis_contents. Overlays cannot be animate()d, these objects can.
/obj/effect/airlock_glass
	name = ""
	icon = null
	anchored = TRUE
	simulated = FALSE
	vis_flags = VIS_INHERIT_ID | VIS_INHERIT_PLANE | VIS_INHERIT_LAYER | VIS_INHERIT_DIR

/// Dark copy of the glass on top of it; only its alpha is animated
/obj/effect/airlock_glass/tint
	color = AIRLOCK_GLASS_COLOR_TINTED
	alpha = 0

/obj/machinery/door/airlock
	/// Glass moved out of the overlays once the airlock is tinted for the first time
	var/obj/effect/airlock_glass/tint_glass
	var/obj/effect/airlock_glass/tint/tint_mask

/obj/machinery/door/airlock/can_polarize()
	return glass

/obj/machinery/door/airlock/update_tint_appearance()
	if (!tint_mask)
		if (!tinted)
			return
		tint_glass = new
		tint_mask = new
		vis_contents += list(tint_glass, tint_mask)
		update_icon()
	animate(tint_mask, alpha = tinted ? 255 : 0, time = AIRLOCK_TINT_FADE_TIME, easing = SINE_EASING)

/obj/machinery/door/airlock/proc/remove_tint_glass()
	if (!tint_mask)
		return
	vis_contents -= list(tint_glass, tint_mask)
	QDEL_NULL(tint_glass)
	QDEL_NULL(tint_mask)

/obj/machinery/door/airlock/Destroy()
	remove_tint_glass()
	return ..()

/obj/machinery/door/airlock/on_update_icon(state = 0, should_update_overlays = TRUE)
	..()
	if (tint_mask)
		tint_glass.icon_state = icon_state
		tint_mask.icon_state = icon_state

/obj/machinery/door/airlock/set_airlock_overlays(state)
	..()
	if (!tint_mask)
		return
	if (!glass)
		remove_tint_glass()
		return
	// Take the glass out of the overlays and draw it from vis_contents, under the tint
	var/glass_overlay = glass_file
	if (window_color && window_color != "none")
		glass_overlay = airlock_icon_cache["[airlock_type]-[window_color]-windowcolor"]
	CutOverlays(glass_overlay)
	ImmediateOverlayUpdate()
	tint_glass.icon = glass_overlay
	tint_mask.icon = glass_file
	// The tint may be drawn above the airlock's overlays, so the ones crossing the glass are repeated on it
	var/list/over_glass = list()
	if (welded)
		over_glass += welded_file
	if (p_open)
		over_glass += panel_file
	if (brace)
		over_glass += image(brace.icon, brace.icon_state)
	var/list/fixed_overlays = list()
	for (var/source in over_glass)
		var/image/overlay = istype(source, /image) ? source : image(source)
		overlay.appearance_flags |= RESET_COLOR | RESET_ALPHA
		fixed_overlays += overlay
	tint_mask.SetOverlays(fixed_overlays)
	tint_mask.ImmediateOverlayUpdate()

/obj/machinery/door/airlock/do_animate(animation)
	..()
	if (!tint_mask)
		return
	var/flick_state
	switch (animation)
		if ("opening", "closing")
			flick_state = animation
		if ("deny", "emag")
			if (density && arePowerSystemsOn())
				flick_state = "deny"
	if (flick_state)
		flick(flick_state, tint_glass)
		flick(flick_state, tint_mask)

/obj/machinery/door/airlock/use_tool(obj/item/tool, mob/living/user, list/click_params)
	// Cable Coil (open panel) - Toggle polarization
	if (isCoil(tool) && p_open && can_polarize())
		if (!issilicon(user) && isElectrified() && shock(user, 75))
			return TRUE
		var/obj/item/stack/cable_coil/cable = tool
		if (polarized)
			if (tinted)
				toggle_tint()
			if (!cable.add(1))
				new /obj/item/stack/cable_coil(user.loc, 1)
			polarized = FALSE
			tint_id = null
			playsound(src, 'sound/items/Wirecutter.ogg', 50, TRUE)
			user.visible_message(
				SPAN_NOTICE("\The [user] removes the tinting wiring from \the [src]."),
				SPAN_NOTICE("You remove the tinting wiring from \the [src].")
			)
			return TRUE
		if (!cable.use(1))
			USE_FEEDBACK_STACK_NOT_ENOUGH(cable, 1, "to wire and polarize \the [src].")
			return TRUE
		playsound(src, 'sound/effects/sparks1.ogg', 50, TRUE)
		polarized = TRUE
		user.visible_message(
			SPAN_NOTICE("\The [user] wires and polarizes \the [src]'s glass with \a [tool]."),
			SPAN_NOTICE("You wire and polarize \the [src]'s glass with \the [tool].")
		)
		return TRUE

	return ..()

// Mapping presets

/obj/machinery/door/airlock/glass/polarized
	name = "Electrochromic Glass Airlock"
	polarized = TRUE

/obj/machinery/door/airlock/glass/polarized/command
	door_color = COLOR_COMMAND_BLUE
	stripe_color = COLOR_SKY_BLUE

/obj/machinery/door/airlock/glass/polarized/security
	door_color = COLOR_NT_RED
	stripe_color = COLOR_ORANGE

/obj/machinery/door/airlock/glass/polarized/engineering
	door_color = COLOR_AMBER
	stripe_color = COLOR_RED

/obj/machinery/door/airlock/glass/polarized/engineering/no_stripe
	stripe_color = null

/obj/machinery/door/airlock/glass/polarized/medical
	door_color = COLOR_WHITE
	stripe_color = COLOR_DEEP_SKY_BLUE

/obj/machinery/door/airlock/glass/polarized/medical/mortus
	door_color = COLOR_DARK_GUNMETAL
	stripe_color = COLOR_SKY_BLUE

/obj/machinery/door/airlock/glass/polarized/virology
	door_color = COLOR_WHITE
	stripe_color = COLOR_GREEN

/obj/machinery/door/airlock/glass/polarized/mining
	door_color = COLOR_PALE_ORANGE
	stripe_color = COLOR_BEASTY_BROWN

/obj/machinery/door/airlock/glass/polarized/atmos
	door_color = COLOR_AMBER
	stripe_color = COLOR_CYAN

/obj/machinery/door/airlock/glass/polarized/research
	door_color = COLOR_WHITE
	stripe_color = COLOR_NT_RED

/obj/machinery/door/airlock/glass/polarized/science
	door_color = COLOR_WHITE
	stripe_color = COLOR_VIOLET

/obj/machinery/door/airlock/glass/polarized/sol
	door_color = COLOR_BLUE_GRAY
	stripe_color = COLOR_AMBER

/obj/machinery/door/airlock/glass/polarized/freezer
	door_color = COLOR_WHITE

/obj/machinery/door/airlock/glass/polarized/maintenance
	name = "Electrochromic Maintenance Access"
	stripe_color = COLOR_AMBER

/obj/machinery/door/airlock/glass/polarized/civilian
	stripe_color = COLOR_CIVIE_GREEN

/obj/machinery/door/airlock/glass/polarized/terran
	door_color = COLOR_DARK_BLUE_GRAY
	stripe_color = COLOR_NT_RED

/obj/machinery/door/airlock/glass/polarized/fleet
	secured_wires = TRUE
	door_color = COLOR_DARK_BLUE_GRAY

/obj/machinery/door/airlock/glass/polarized/fleet/stripe
	stripe_color = COLOR_SOL

/obj/machinery/door/airlock/glass/polarized/fleet/gunmetal
	door_color = COLOR_GUNMETAL

/obj/machinery/door/airlock/glass/polarized/fleet/gunmetal/stripe
	stripe_color = COLOR_SOL

/obj/machinery/door/airlock/glass/polarized/facolony/jail
	name = "Temporary Detention"
	stripe_color = COLOR_NT_RED

/obj/machinery/door/airlock/multi_tile/glass/polarized
	name = "Electrochromic Glass Airlock"
	polarized = TRUE

/obj/machinery/door/airlock/multi_tile/glass/polarized/command
	door_color = COLOR_COMMAND_BLUE
	stripe_color = COLOR_SKY_BLUE

/obj/machinery/door/airlock/multi_tile/glass/polarized/security
	door_color = COLOR_NT_RED
	stripe_color = COLOR_ORANGE

/obj/machinery/door/airlock/multi_tile/glass/polarized/engineering
	door_color = COLOR_AMBER
	stripe_color = COLOR_RED

/obj/machinery/door/airlock/multi_tile/glass/polarized/engineering/no_stripe
	stripe_color = null

/obj/machinery/door/airlock/multi_tile/glass/polarized/medical
	door_color = COLOR_WHITE
	stripe_color = COLOR_DEEP_SKY_BLUE

/obj/machinery/door/airlock/multi_tile/glass/polarized/medical/mortus
	door_color = COLOR_DARK_GUNMETAL
	stripe_color = COLOR_SKY_BLUE

/obj/machinery/door/airlock/multi_tile/glass/polarized/virology
	door_color = COLOR_WHITE
	stripe_color = COLOR_GREEN

/obj/machinery/door/airlock/multi_tile/glass/polarized/mining
	door_color = COLOR_PALE_ORANGE
	stripe_color = COLOR_BEASTY_BROWN

/obj/machinery/door/airlock/multi_tile/glass/polarized/atmos
	door_color = COLOR_AMBER
	stripe_color = COLOR_CYAN

/obj/machinery/door/airlock/multi_tile/glass/polarized/research
	door_color = COLOR_WHITE
	stripe_color = COLOR_NT_RED

/obj/machinery/door/airlock/multi_tile/glass/polarized/science
	door_color = COLOR_WHITE
	stripe_color = COLOR_VIOLET

/obj/machinery/door/airlock/multi_tile/glass/polarized/sol
	door_color = COLOR_BLUE_GRAY
	stripe_color = COLOR_AMBER

/obj/machinery/door/airlock/multi_tile/glass/polarized/freezer
	door_color = COLOR_WHITE

/obj/machinery/door/airlock/multi_tile/glass/polarized/maintenance
	name = "Electrochromic Maintenance Access"
	stripe_color = COLOR_AMBER

/obj/machinery/door/airlock/multi_tile/glass/polarized/civilian
	stripe_color = COLOR_CIVIE_GREEN

/obj/machinery/door/airlock/multi_tile/glass/polarized/terran
	door_color = COLOR_DARK_BLUE_GRAY
	stripe_color = COLOR_NT_RED

/obj/machinery/door/airlock/multi_tile/glass/polarized/fleet
	secured_wires = TRUE
	door_color = COLOR_DARK_BLUE_GRAY

/obj/machinery/door/airlock/multi_tile/glass/polarized/fleet/stripe
	stripe_color = COLOR_SOL

/obj/machinery/door/airlock/multi_tile/glass/polarized/fleet/gunmetal
	door_color = COLOR_GUNMETAL

/obj/machinery/door/airlock/multi_tile/glass/polarized/fleet/gunmetal/stripe
	stripe_color = COLOR_SOL

/obj/machinery/door/window/polarized
	name = "electrochromic door"
	polarized = TRUE

/obj/machinery/door/window/polarized/right
	icon_state = "right"
	base_state = "right"

/obj/machinery/door/window/brigdoor/polarized
	name = "electrochromic secure door"
	polarized = TRUE

/obj/machinery/door/window/brigdoor/polarized/right
	icon_state = "rightsecure"
	base_state = "rightsecure"

#undef WINDOOR_COLOR_TINTED
#undef AIRLOCK_GLASS_COLOR_TINTED
#undef AIRLOCK_TINT_FADE_TIME
