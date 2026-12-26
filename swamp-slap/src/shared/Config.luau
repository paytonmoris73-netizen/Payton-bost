-- All tuning lives here. Speeds are studs per second.
return {
	MAX_SPEED = 70,
	MAX_FALL = 110,

	-- VR arms
	ARM_LENGTH = 1.7,
	HAND_RADIUS = 0.45,
	LAUNCH_BOOST = 1.1,
	LIFT_SPEED = 1.5, -- hand speed away from a surface that counts as letting go
	SNAP_TURN_DEGREES = 45,

	-- flat-screen arms (PC, phone, tablet, console)
	REACH = 9,
	PUSH_POWER = 24,
	PUSH_HOP = 48,
	PUSH_COOLDOWN = 0.22, -- per hand, so alternating hands is fastest
	WALL_KICK = 72,
	CLIMB_STIFFNESS = 9,
	HANG_DISTANCE = 0.5,

	-- damping rates (bigger = stops sooner)
	GROUND_DRAG = 4,
	SLIDE_DRAG = 0.35,
	ICE_DRAG = 0.15,
	AIR_DRAG = 0.05,
	AIR_STEER = 14,

	BOUNCE_POWER = 75, -- a part's "Power" attribute overrides this

	TAG_REACH = 2.5,
	TOUCH_REACH = 4.5,
	ROUND_SECONDS = 120,
	INTERMISSION_SECONDS = 10,
	MIN_PLAYERS = 2,
	FROG_COLOR = Color3.fromRGB(88, 190, 80),
	IT_COLOR = Color3.fromRGB(240, 90, 40),
}
