-- lune run tests/run   (math tests + builds every map against real Roblox datatypes)
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local roblox = require("@lune/roblox")

local env = {
	Vector3 = roblox.Vector3, CFrame = roblox.CFrame, Color3 = roblox.Color3, Enum = roblox.Enum,
	UDim2 = roblox.UDim2, Instance = roblox.Instance,
}
local Vector3, CFrame = env.Vector3, env.CFrame

local Random = {}
function Random.new(seed)
	local state = seed
	local function unit()
		state = (state * 16807) % 2147483647
		return state / 2147483647
	end
	return { NextNumber = function(_, a, b)
		return (a or 0) + unit() * ((b or 1) - (a or 0))
	end }
end
env.Random = Random
env.typeof = function(value)
	local name = typeof(value)
	if name == "userdata" then
		local ok, isVector = pcall(function()
			return value.Magnitude ~= nil and value.Z ~= nil
		end)
		return if ok and isVector then "Vector3" else "CFrame"
	end
	return name
end

local fills = 0
env.workspace = { Terrain = { FillBlock = function() fills += 1 end, FillBall = function() fills += 1 end } }

local function load(path)
	local chunk = luau.load(fs.readFile(path), { debugName = path, environment = env })
	return chunk()
end

local passed = 0
local function check(name, condition)
	assert(condition, "FAILED: " .. name)
	passed += 1
end

local Math = load("src/shared/MovementMath.luau")
local v = Vector3.new
check("speed is capped", math.abs(Math.flat(Math.clampSpeed(v(500, 0, 0), 70, 110)).Magnitude - 70) < 1e-3)
check("fall is capped", Math.clampSpeed(v(0, -500, 0), 70, 110).Y == -110)
local one = Math.drag(v(50, 0, 0), 4, 1 / 30)
local two = Math.drag(Math.drag(v(50, 0, 0), 4, 1 / 60), 4, 1 / 60)
check("drag is frame-rate independent", (one - two).Magnitude < 1e-3)
check("push goes forward and up", Math.groundPush(v(0, 0, 0), v(0, -0.5, -1), 17, 24).Z < -16)
check("wall kick leaves the wall", Math.wallKick(v(-1, 0, 0), v(1, 0, 0), 46).X > 0)
check("slack rope is free", Math.swing(v(0, -3, 0), v(5, -5, 0), v(0, 0, 0), 7) == v(5, -5, 0))
check("taut rope stops stretching", Math.swing(v(0, -7.01, 0), v(0, -20, 0), v(0, 0, 0), 7).Y > -1)
check("bounce reverses a fall", Math.bounce(v(3, -40, 0), v(0, 1, 0), 75) == v(3, 75, 0))
check("normal move accepted", Math.plausibleMove(v(0, 0, 0), v(10, 0, 0), 0.15, 70, 110))
check("teleport rejected", not Math.plausibleMove(v(0, 0, 0), v(200, 0, 0), 0.15, 70, 110))
check("flying up too fast rejected", not Math.plausibleMove(v(0, 0, 0), v(0, 60, 0), 0.15, 70, 110))

local Kit = load("src/server/Maps/Kit.luau")
local total = 0
for index, name in { "Lobby", "Wildwood", "Frostfall", "Canyon", "SkyIslands", "Facility" } do
	local folder = roblox.Instance.new("Folder")
	local map = Kit.new(folder, v((index - 1) * 1500, 0, 0), index)
	load(`src/server/Maps/{name}.luau`)(map)
	local count = #folder:GetChildren()
	total += count
	print(`{name}: {count} instances, {#map.portals} portals, {#map.orbs} secrets, {#map.movers} movers`)
	check(name .. " has a way out", #map.portals >= 1)
	check(name .. " has secrets", #map.orbs >= 1)

	local function inside(part, point, margin)
		local p = part.CFrame:PointToObjectSpace(point)
		if part:IsA("Part") and part.Shape == roblox.Enum.PartType.Ball then
			return p.Magnitude < part.Size.X / 2 + margin
		end
		local half = part.Size / 2
		return math.abs(p.X) < half.X + margin and math.abs(p.Y) < half.Y + margin and math.abs(p.Z) < half.Z + margin
	end
	for _, part in folder:GetChildren() do
		if part:IsA("BasePart") and part.CanCollide then
			check(name .. " spawn is clear", not inside(part, map.spawnPoint, 0.5))
			for _, orb in map.orbs do
				check(`{name} secret at {orb.CFrame.Position - map.origin} is not buried in a part at {part.CFrame.Position - map.origin}`, not inside(part, orb.CFrame.Position, 0))
			end
		end
	end
end
print(`{total} instances, {fills} terrain fills, {passed} checks passed`)
