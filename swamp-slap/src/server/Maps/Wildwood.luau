local M, rgb, v = Enum.Material, Color3.fromRGB, Vector3.new

return function(map)
	local bark, leaf, plank = rgb(94, 66, 44), rgb(48, 116, 54), rgb(140, 104, 66)
	local random = map.random
	map:ground(v(360, 16, 360), v(0, -8, 0), M.LeafyGrass)
	for _ = 1, 14 do
		map:mound(v(random:NextNumber(-150, 150), -9, random:NextNumber(-150, 150)), random:NextNumber(12, 18), M.Ground)
	end
	map:arrive(v(0, 0.5, 130))

	-- six giant trees with decks at three heights
	local trees = { v(-70, 0, 60), v(10, 0, 40), v(80, 0, 0), v(30, 0, -70), v(-60, 0, -50), v(-110, 0, 0) }
	for i, at in trees do
		map:pillar(at, 90, 14, bark, M.Wood)
		for _, offset in { v(0, 94, 0), v(12, 86, 5), v(-12, 87, -6) } do
			map:ball(at + offset, 26, leaf, M.LeafyGrass)
		end
		local height = 14 + (i % 3) * 12
		map:part(v(28, 1.5, 28), at + v(0, height, 0), plank, M.WoodPlanks)
		map:part(v(20, 1.5, 20), at + v(0, height + 26, 0), plank, M.WoodPlanks)
		-- bark rungs: the climbing route
		for step = 1, math.floor(height / 5) do
			map:part(v(4, 1, 3), CFrame.new(at) * CFrame.Angles(0, step * 0.9, 0) * CFrame.new(0, step * 5, 8), bark, M.Wood)
		end
		-- branches to hop along
		for k = 1, 3 do
			local a = i + k * 2.1
			local from = at + v(0, height + 8 + k * 7, 0)
			local to = from + v(math.cos(a) * 24, 3, math.sin(a) * 24)
			map:beam(from, to, 3, bark, M.Wood)
			map:ball(to + v(0, 3, 0), 7, leaf, M.LeafyGrass, { CanCollide = false })
		end
	end
	for i = 1, #trees do
		local j = i % #trees + 1
		map:bridge(trees[i] + v(0, 15 + (i % 3) * 12, 0), trees[j] + v(0, 15 + (j % 3) * 12, 0), 7, plank)
	end

	-- treehouse on the first tree
	local house = trees[1] + v(0, 14 + 12, 0)
	for _, wall in { { v(14, 9, 1), v(0, 5, -13) }, { v(1, 9, 14), v(-13, 5, -6) } } do
		map:part(wall[1], house + wall[2], plank, M.WoodPlanks)
	end
	map:part(v(17, 1, 17), house + v(-5, 10, -6), rgb(150, 60, 50), M.WoodPlanks)

	-- giant mushrooms are bounce pads
	for _, info in { { v(45, 0, 75), 9 }, { v(60, 0, 55), 17 }, { v(-25, 0, 0), 7 }, { v(-95, 0, -80), 12 } } do
		map:pillar(info[1], info[2], 5, rgb(235, 225, 200), M.SmoothPlastic)
		map:bouncer(info[1] + v(0, info[2] + 0.7, 0), 16, 70 + info[2])
	end

	-- waterfall cliff with a cave behind it
	map:part(v(30, 60, 24), v(105, 30, -115), rgb(100, 100, 92), M.Rock)
	map:part(v(30, 60, 24), v(55, 30, -115), rgb(100, 100, 92), M.Rock)
	map:part(v(20, 42, 24), v(80, 39, -115), rgb(100, 100, 92), M.Rock)
	map:part(v(20, 60, 2), v(80, 30, -101), rgb(120, 200, 255), M.Glass, { Transparency = 0.45, CanCollide = false })
	map:orb(v(80, 8, -122))

	-- advanced line: ropes between the highest canopies
	for i = 0, 3 do
		local x = -40 + i * 20
		map:beam(v(x - 4, 78, -10), v(x + 4, 78, -10), 2, bark, M.Wood)
		map:swingRope(v(x, 77, -10), 16)
	end
	map:orb(v(-110, 90, 14))
	map:orb(v(10, 108, 40))
	map:trial(v(-70, 5, 85), trees[3] + v(0, 14 + 26 + 7, 0))
	map:border(176, 170)
end
