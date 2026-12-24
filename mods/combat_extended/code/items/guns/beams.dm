/// Heat output per fully absorbed point of damage. The Perun fires the base beam,
/// so other laser families explicitly restore standard output for their descendants.
/obj/item/projectile
	var/ce_laser_heat_mult = 1


/obj/item/projectile/beam
	ce_laser_heat_mult = 0.7


/obj/item/projectile/beam/smalllaser
	ce_laser_heat_mult = 0.5


/obj/item/projectile/beam/midlaser
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/xray
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/pulse
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/sniper
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/heavylaser
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/emitter
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/particle
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/plasmacutter
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/darkmatter
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/pointdefense
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/blue
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/mindflayer
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/bunkerbuster
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/drone
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/lastertag
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/megabot
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/legion
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/psi
	ce_laser_heat_mult = 1


/obj/item/projectile/beam/weak_apex_laser
	ce_laser_heat_mult = 1


#ifdef CONTENT_PACK_INFINITY
/obj/item/projectile/beam/lkw
	ce_laser_heat_mult = 1
#endif
