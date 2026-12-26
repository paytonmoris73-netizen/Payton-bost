local M, rgb, v = Enum.Material, Color3.fromRGB, Vector3.new

return function(map)
	map:ground(v(240, 16, 240), v(0, -8, 0), M.Grass)
	map:mound(v(-80, -6, 80), 22, M.Ground)
	map:mound(v(85, -8, -85), 26, M.Ground)

	local spawn = Instance.new("SpawnLocation")
	spawn.Anchored, spawn.Neutral, spawn.Duration = true, true, 0
	spawn.Size = v(14, 1, 14)
	spawn.Position = map.origin + v(0, 0.5, 20)
	spawn.Color = rgb(80, 170, 90)
	spawn.Parent = map.folder
	map.spawnPoint = map.origin + v(0, 6, 20)

	-- the big meeting tree is the landmark
	map:pillar(v(0, 0, -10), 40, 12, rgb(96, 68, 44), M.Wood)
	for _, p in { v(0, 46, -10), v(10, 40, -6), v(-11, 40, -12), v(3, 41, -21) } do
		map:ball(p, 20, rgb(56, 130, 62), M.Grass)
	end
	for i = 1, 8 do -- spiral of ledges up the tree: climbing practice
		local a = i * 0.8
		map:part(v(6, 1.2, 6), v(math.cos(a) * 9, i * 4.2, -10 + math.sin(a) * 9), rgb(130, 95, 60), M.WoodPlanks)
	end
	map:orb(v(0, 58, -10))

	for i = 0, 11 do
		local a = i / 12 * math.pi * 2
		map:pillar(v(math.cos(a) * 34, 0, math.sin(a) * 34), 2.5, 7, rgb(70, 150, 70), M.Grass) -- lily seats
	end

	local portals = {
		{ "Wildwood", "The Wildwood", rgb(90, 210, 90) },
		{ "Frostfall", "Frostfall", rgb(150, 210, 255) },
		{ "Canyon", "Sunscar Canyon", rgb(255, 160, 80) },
		{ "SkyIslands", "Sky Islands", rgb(210, 160, 255) },
		{ "Facility", "The Sunken Lab", rgb(80, 255, 220) },
	}
	for i, info in portals do
		map:portal(v((i - 3) * 30, 0, -70), info[1], info[2], info[3])
	end

	-- practice corner: a wall, a bouncer, a rope
	map:part(v(2, 20, 26), v(62, 10, 10), rgb(120, 120, 130), M.Brick)
	map:sign(v(62, 25, 10), "Climb me", rgb(255, 255, 255))
	map:bouncer(v(-60, 0.8, 0), 10, 80)
	map:part(v(2, 24, 2), v(-55, 12, 40), rgb(96, 68, 44), M.Wood)
	map:part(v(12, 1.5, 2), v(-61, 23, 40), rgb(96, 68, 44), M.Wood)
	map:swingRope(v(-65, 23, 40), 14)
	map:border(116, 90)
end
