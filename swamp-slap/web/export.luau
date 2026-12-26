-- lune run web/export : runs the Roblox map scripts and writes their layout into the web preview.
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local serde = require("@lune/serde")
local roblox = require("@lune/roblox")

local env = {
	Vector3 = roblox.Vector3, CFrame = roblox.CFrame, Color3 = roblox.Color3, Enum = roblox.Enum,
	UDim2 = roblox.UDim2, Instance = roblox.Instance,
}
local Random = {}
function Random.new(seed)
	local state = seed
	return { NextNumber = function(_, a, b)
		state = (state * 16807) % 2147483647
		return (a or 0) + state / 2147483647 * ((b or 1) - (a or 0))
	end }
end
env.Random = Random
env.typeof = function(value)
	local ok, isVector = pcall(function()
		return value.Magnitude ~= nil and value.Z ~= nil
	end)
	return if ok and isVector then "Vector3" elseif typeof(value) == "userdata" then "CFrame" else typeof(value)
end

local terrain
env.workspace = { Terrain = {
	FillBlock = function(_, cf, size, material) table.insert(terrain, { "box", cf.Position, size, material.Name }) end,
	FillBall = function(_, p, radius, material) table.insert(terrain, { "ball", p, roblox.Vector3.one * radius * 2, material.Name }) end,
} }

local function load(path)
	return luau.load(fs.readFile(path), { debugName = path, environment = env })()
end

local function round(n) return math.floor(n * 100 + 0.5) / 100 end
local function vec(v) return { round(v.X), round(v.Y), round(v.Z) } end
local function rgb(c) return math.floor(c.R * 255 + 0.5) * 65536 + math.floor(c.G * 255 + 0.5) * 256 + math.floor(c.B * 255 + 0.5) end
local ground = { Grass = 0x5a9a48, LeafyGrass = 0x4a8a3c, Ground = 0x6e5a40, Snow = 0xeef4fb, Ice = 0x9fd4f8, Sand = 0xe3bd80, Slate = 0x5a5f68 }

local Kit = load("src/server/Maps/Kit.luau")
local Moods = load("src/shared/Moods.luau")
env.Color3 = roblox.Color3
local out = { config = {}, maps = {} }
for key, value in load("src/shared/Config.luau") do
	if type(value) == "number" then
		out.config[key] = value
	end
end

for _, name in { "Lobby", "Wildwood", "Frostfall", "Canyon", "SkyIslands", "Facility" } do
	terrain = {}
	local folder = roblox.Instance.new("Folder")
	local map = Kit.new(folder, roblox.Vector3.zero, table.find({ "Lobby", "Wildwood", "Frostfall", "Canyon", "SkyIslands", "Facility" }, name))
	load(`src/server/Maps/{name}.luau`)(map)

	local mood = Moods[name]
	local data = {
		title = mood.Title, sky = rgb(mood.Fog), ambient = rgb(mood.Ambient), brightness = mood.Brightness,
		spawn = vec(map.spawnPoint), parts = {}, signs = {},
	}
	for _, t in terrain do
		table.insert(data.parts, { s = if t[1] == "ball" then 2 else 0, p = vec(t[2]), d = vec(t[3]), c = ground[t[4]] or 0x777777, m = t[4] })
	end

	local special = {}
	for _, portal in map.portals do special[portal.part] = { portal = portal.target } end
	for i, orb in map.orbs do special[orb] = { orb = i } end
	for _, mover in map.movers do special[mover.part] = { move = vec(mover.travel), speed = mover.speed } end
	if map.start then special[map.start] = { trial = "start" } end
	if map.finish then special[map.finish] = { trial = "finish" } end

	for _, part in folder:GetChildren() do
		local cf = part.CFrame
		local board = part:FindFirstChildOfClass("BillboardGui")
		if board then
			local label = board:FindFirstChildOfClass("TextLabel")
			table.insert(data.signs, { p = vec(cf.Position), t = label.Text, c = rgb(label.TextColor3) })
			continue
		end
		local shape = 0
		if part.ClassName == "Part" then
			shape = if part.Shape == roblox.Enum.PartType.Cylinder then 1 elseif part.Shape == roblox.Enum.PartType.Ball then 2 else 0
		end
		local r, u, look = cf.RightVector, cf.UpVector, cf.LookVector
		local entry = {
			s = shape, p = vec(cf.Position), d = vec(part.Size), c = rgb(part.Color), m = part.Material.Name,
			r = { round(r.X), round(u.X), round(-look.X), round(r.Y), round(u.Y), round(-look.Y), round(r.Z), round(u.Z), round(-look.Z) },
		}
		if part.ClassName == "SpawnLocation" then entry.p = vec(part.Position) end
		if part.Transparency > 0 then entry.a = round(part.Transparency) end
		if not part.CanCollide then entry.ghost = true end
		if part:GetAttribute("Surface") then entry.surface = part:GetAttribute("Surface") end
		if part:GetAttribute("Power") then entry.power = part:GetAttribute("Power") end
		for key, value in special[part] or {} do entry[key] = value end
		table.insert(data.parts, entry)
	end
	out.maps[name] = data
end

local page = fs.readFile("web/template.html")
local json = serde.encode("json", out)
local a, b = string.find(page, "__DATA__", 1, true)
fs.writeFile("web/index.html", string.sub(page, 1, a - 1) .. json .. string.sub(page, b + 1))
print("wrote web/index.html", #json, "bytes of map data")
