local M, rgb, v = Enum.Material, Color3.fromRGB, Vector3.new

return function(map)
	local random = map.random
	local red, orange, sand, wood = rgb(170, 90, 60), rgb(205, 125, 70), rgb(230, 190, 130), rgb(125, 85, 55)
	map:ground(v(360, 16, 360), v(0, -8, 0), M.Sand)
	map:arrive(v(0, 0.5, 140))

	-- two banded cliff walls make the ravine
	for _, side in { -1, 1 } do
		for i = 0, 9 do
			local z = -140 + i * 30
			local height = random:NextNumber(55, 85)
			for band = 0, 3 do
				local jut = random:NextNumber(-4, 4)
				map:part(v(40, height / 4, 30), v(side * (55 + jut), height / 8 + band * height / 4, z), if band % 2 == 0 then red else orange, M.Sandstone)
			end
		end
	end

	-- wall-bounce alley: alternating pads
	for i = 0, 5 do
		local side = if i % 2 == 0 then -1 else 1
		local pad = map:part(v(2, 12, 12), v(side * 30, 10 + i * 8, 90 - i * 22), rgb(240, 90, 80), M.Neon)
		pad:SetAttribute("Surface", "Bounce")
		pad:SetAttribute("Power", 55)
		map:part(v(10, 1.5, 10), v(side * 30, 2 + i * 8, 80 - i * 22), sand, M.Sandstone)
	end

	-- hanging bridges and rope swings across the ravine
	map:bridge(v(-35, 45, 40), v(35, 48, 40), 8, wood)
	map:bridge(v(-35, 58, -60), v(35, 52, -60), 8, wood)
	for i = 0, 4 do
		local z = 10 - i * 22
		map:beam(v(-38, 62, z), v(38, 62, z), 2.5, wood, M.Wood)
		map:swingRope(v(if i % 2 == 0 then -8 else 8, 61, z), 22)
	end

	-- the great arch is the landmark
	for _, x in { -30, 30 } do
		map:pillar(v(x, 0, -125), 90, 16, orange, M.Sandstone)
	end
	for i = 0, 10 do
		local a = i / 10 * math.pi
		map:ball(v(-math.cos(a) * 30, 88 + math.sin(a) * 22, -125), 18, red, M.Sandstone)
	end
	map:orb(v(0, 122, -125))

	-- ruins
	for _, x in { -20, -8, 8, 20 } do
		map:pillar(v(x, 0, -95), random:NextNumber(10, 24), 4, sand, M.Limestone)
	end
	map:part(v(46, 2, 8), v(0, 1, -95), sand, M.Limestone)

	-- hidden underground passage behind the west cliff foot
	map:part(v(10, 1, 70), v(-30, 0.5, -20), sand, M.Sandstone)
	map:part(v(1, 9, 70), v(-25, 5, -20), red, M.Sandstone)
	map:part(v(12, 2, 70), v(-30, 10, -20), red, M.Sandstone)
	map:orb(v(-31, 4, -50))
	map:orb(v(0, 66, -60))
	map:trial(v(0, 5, 105), v(0, 64, -60))
	map:border(176, 170)
end
