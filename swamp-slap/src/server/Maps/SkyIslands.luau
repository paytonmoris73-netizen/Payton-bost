local M, rgb, v = Enum.Material, Color3.fromRGB, Vector3.new

return function(map)
	local random = map.random
	local grass, rock, marble, wood = rgb(100, 180, 90), rgb(120, 105, 100), rgb(230, 225, 210), rgb(130, 95, 65)

	local function island(at, width)
		map:part(v(width, 3, width), at, grass, M.Grass)
		map:part(v(width * 0.75, 7, width * 0.75), at - v(0, 5, 0), rock, M.Rock)
		map:part(v(width * 0.45, 8, width * 0.45), at - v(0, 12, 0), rock, M.Slate)
		for _ = 1, 3 do
			local p = at + v(random:NextNumber(-0.4, 0.4) * width, 2.5, random:NextNumber(-0.4, 0.4) * width)
			map:ball(p, 2, rgb(120, 255, 230), M.Neon, { CanCollide = false })
		end
	end

	island(v(0, 0, 110), 50)
	map:arrive(v(0, 2, 105))

	-- beginner route: stepping stones
	for i = 1, 5 do
		island(v(math.sin(i) * 8, i * 3, 85 - i * 18), 13)
	end
	island(v(0, 20, -40), 60)

	-- temple on the central island
	map:part(v(30, 2, 22), v(0, 22.5, -48), marble, M.Marble)
	for _, x in { -12, -4, 4, 12 } do
		for _, z in { -57, -39 } do
			map:pillar(v(x, 23, z), 16, 3, marble, M.Marble)
		end
	end
	map:part(v(32, 3, 24), v(0, 40.5, -48), marble, M.Marble)
	map:part(v(18, 4, 14), v(0, 44, -48), rgb(90, 180, 200), M.Slate)
	map:orb(v(0, 26, -48))

	-- intermediate: moving platforms east
	for i = 0, 3 do
		map:mover(v(10, 1.5, 10), v(36 + i * 22, 24 + i * 7, -40), v(0, 0, if i % 2 == 0 then 30 else -30), 0.9 + i * 0.1, wood, M.WoodPlanks)
	end
	island(v(130, 52, -40), 30)
	map:orb(v(130, 58, -40))

	-- advanced: swings west, then a climbing spire
	for i = 0, 3 do
		local x = -42 - i * 24
		map:part(v(10, 4, 10), v(x, 62 + i * 4, -40), rock, M.Rock)
		map:swingRope(v(x, 60 + i * 4, -40), 22)
	end
	island(v(-140, 40, -40), 28)
	map:pillar(v(-140, 41, -40), 60, 10, marble, M.Marble)
	for i = 1, 11 do
		local a = i * 1.3
		map:part(v(5, 1, 5), v(-140 + math.cos(a) * 7, 42 + i * 5, -40 + math.sin(a) * 7), rgb(90, 180, 200), M.Slate)
	end
	map:part(v(16, 1.5, 16), v(-140, 102, -40), marble, M.Marble)
	map:orb(v(-140, 108, -40))

	map:bridge(v(0, 22, -68), v(0, 30, -110), 8, wood)
	island(v(0, 29, -125), 32)
	map:part(v(8, 48, 1), v(0, 4, -142), rgb(140, 210, 255), M.Glass, { Transparency = 0.4, CanCollide = false })
	map:bouncer(v(14, 32, -125), 8, 95, rgb(180, 120, 255))
	map:trial(v(0, 8, 92), v(0, 34, -125))
end
