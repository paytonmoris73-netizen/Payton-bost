local M, rgb, v = Enum.Material, Color3.fromRGB, Vector3.new

return function(map)
	local steel, dark, teal, warn = rgb(115, 122, 130), rgb(52, 56, 64), rgb(60, 240, 220), rgb(240, 180, 40)
	map:ground(v(300, 16, 300), v(0, -8, 0), M.Slate)
	map:arrive(v(0, 0.5, 110))

	local function strip(at, size, color)
		local s = map:part(size, at, color, M.Neon, { CanCollide = false })
		local light = Instance.new("PointLight")
		light.Color, light.Range, light.Brightness = color, 30, 1.5
		light.Parent = s
	end

	-- shell of the main hall
	for _, x in { -80, 80 } do
		map:part(v(4, 80, 180), v(x, 40, -20), dark, M.DiamondPlate)
		for z = -90, 50, 35 do
			strip(v(x - math.sign(x) * 2.3, 30, z), v(0.4, 24, 1.5), teal)
		end
	end
	map:part(v(164, 80, 4), v(0, 40, -112), dark, M.DiamondPlate)

	-- three floors of catwalks, leaving gaps to jump
	for level = 1, 3 do
		local y = level * 18
		for _, x in { -66, 66 } do
			map:part(v(20, 1.5, 70), v(x, y, 20), steel, M.Metal)
			map:part(v(20, 1.5, 60), v(x, y, -65), steel, M.Metal)
		end
		map:part(v(112, 1.5, 12), v(0, y, -95 + level * 22), steel, M.Metal)
		strip(v(0, y - 1, -95 + level * 22), v(100, 0.4, 0.6), if level == 2 then warn else teal)
	end

	-- giant pipes to run along and a wall-bounce shaft
	for i, y in { 10, 28, 46 } do
		local pipe = map:part(v(150, 6, 6), v(0, y, 50 - i * 30), rgb(150, 90, 60), M.CorrodedMetal)
		pipe.Shape = Enum.PartType.Cylinder
	end
	map:part(v(2, 70, 18), v(-18, 35, -100), steel, M.Metal)
	map:part(v(2, 70, 18), v(8, 35, -100), steel, M.Metal)
	map:orb(v(-5, 72, -100))

	-- vent tunnel (hidden shortcut)
	for _, info in { { v(8, 1, 90), v(95, 18, -10) }, { v(1, 8, 90), v(99, 22, -10) }, { v(8, 1, 90), v(95, 26.5, -10) } } do
		map:part(info[1], info[2], steel, M.Metal)
	end
	map:part(v(1, 8, 70), v(91, 22, -20), steel, M.Metal, { Transparency = 0.5 })
	strip(v(95, 26, -10), v(1, 0.3, 80), warn)
	map:orb(v(95, 22, -52))

	-- moving machinery: sweepers and a lift
	map:mover(v(14, 2, 14), v(0, 2, 40), v(0, 34, 0), 0.6, warn, M.DiamondPlate)
	map:mover(v(4, 12, 12), v(-50, 42, -30), v(100, 0, 0), 0.7, warn, M.DiamondPlate)
	map:mover(v(10, 1.5, 10), v(-40, 58, 10), v(80, 0, 0), 0.5, steel, M.Metal)

	-- secret laboratory behind the back wall, entered from above
	map:part(v(50, 1.5, 30), v(40, 42, -128), steel, M.Metal)
	for i = -1, 1 do
		map:pillar(v(40 + i * 12, 43, -132), 9, 5, rgb(120, 255, 120), M.ForceField)
	end
	map:orb(v(40, 47, -120))
	map:bouncer(v(40, 0.8, -90), 12, 100, teal)
	map:trial(v(0, 5, 80), v(0, 60, -29))
	map:border(150, 140)
end
