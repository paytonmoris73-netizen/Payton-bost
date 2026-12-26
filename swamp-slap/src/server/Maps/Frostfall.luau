local M, rgb, v = Enum.Material, Color3.fromRGB, Vector3.new

return function(map)
	local random = map.random
	local snow, ice, rock, wood = rgb(235, 242, 250), rgb(160, 215, 250), rgb(105, 115, 130), rgb(120, 82, 55)
	map:ground(v(360, 16, 360), v(0, -8, 0), M.Snow)
	map:ground(v(120, 4, 100), v(0, -2, 0), M.Ice) -- frozen lake
	map:arrive(v(0, 0.5, 130))

	-- the mountain: stacked terraces, climbable on every face
	local base = v(0, 0, -115)
	for i = 0, 4 do
		local width = 110 - i * 20
		map:part(v(width, 18, width * 0.7), base + v(0, 9 + i * 18, -i * 4), rock, M.Rock)
		map:part(v(width + 2, 1.2, width * 0.7 + 2), base + v(0, 18.6 + i * 18, -i * 4), snow, M.Snow)
	end
	map:pillar(base + v(0, 91, -16), 14, 3, wood, M.Wood)
	map:part(v(9, 5, 0.6), base + v(5, 102, -16), rgb(220, 70, 70), M.Fabric)
	map:orb(base + v(0, 109, -16))

	-- ice tunnel under the lake's far shore
	map:part(v(12, 1, 60), v(-95, 1, -20), ice, M.Ice)
	map:part(v(2, 12, 60), v(-102, 7, -20), ice, M.Glacier)
	map:part(v(2, 12, 60), v(-88, 7, -20), ice, M.Glacier)
	map:part(v(16, 2, 60), v(-95, 14, -20), ice, M.Glacier, { Transparency = 0.35 })
	map:orb(v(-95, 5, -45))

	-- glacier shards and a long-jump line
	for i = 0, 6 do
		local top = v(80 + (i % 2) * 14, 8 + i * 7, 70 - i * 30)
		map:part(v(12, 2, 12), top, ice, M.Ice)
		map:part(v(5, top.Y, 5), v(top.X, top.Y / 2, top.Z), ice, M.Glacier)
	end

	-- cabins
	for _, at in { v(-60, 0, 80), v(55, 0, 85) } do
		map:part(v(18, 10, 14), at + v(0, 5, 0), wood, M.WoodPlanks)
		for _, s in { -1, 1 } do
			map:part(v(20, 1.2, 10), CFrame.new(at + v(0, 12.5, s * 3.8)) * CFrame.Angles(s * math.rad(32), 0, 0), snow, M.Snow)
		end
		map:part(v(4, 6, 0.4), at + v(0, 3, 7.2), rgb(255, 190, 100), M.Neon)
	end

	-- snowy pines
	for _ = 1, 26 do
		local x = random:NextNumber(70, 165) * (if random:NextNumber() > 0.5 then 1 else -1)
		local at = v(x, 0, random:NextNumber(-60, 165))
		local h = random:NextNumber(14, 24)
		map:pillar(at, h, 2.5, wood, M.Wood)
		for k = 0, 2 do
			map:part(v(11 - k * 3, 2.5, 11 - k * 3), at + v(0, h * 0.55 + k * 4.5, 0), rgb(50, 95, 80), M.Grass)
		end
	end

	-- frozen waterfall and a bridge across the gap
	map:part(v(16, 70, 6), v(-80, 35, -110), ice, M.Ice, { Transparency = 0.2 })
	map:bridge(v(-72, 70, -110), v(-24, 73, -125), 7, wood)
	map:part(v(18, 2, 18), v(-80, 71, -110), snow, M.Snow)
	map:orb(v(-80, 76, -110))
	map:trial(v(80, 5, 90), base + v(20, 96, -16))
	map:border(176, 180)
end
