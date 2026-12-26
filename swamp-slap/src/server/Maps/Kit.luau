-- Building blocks shared by the maps. All positions are relative to the map's origin.
local Kit = {}
Kit.__index = Kit

local M = Enum.Material
local rgb = Color3.fromRGB

function Kit.new(folder, origin, seed)
	return setmetatable({
		folder = folder, origin = origin, random = Random.new(seed * 97),
		portals = {}, orbs = {}, movers = {}, spawnPoint = origin + Vector3.new(0, 6, 0),
	}, Kit)
end

function Kit:part(size, cf, color, material, props)
	local p = Instance.new("Part")
	p.Anchored = true
	p.TopSurface, p.BottomSurface = Enum.SurfaceType.Smooth, Enum.SurfaceType.Smooth
	p.Size = size
	p.CFrame = (if typeof(cf) == "Vector3" then CFrame.new(cf) else cf) + self.origin
	p.Color = color
	p.Material = material or M.SmoothPlastic
	for key, value in props or {} do
		(p :: any)[key] = value
	end
	p.Parent = self.folder
	return p
end

function Kit:ball(position, diameter, color, material, props)
	local p = self:part(Vector3.one * diameter, position, color, material, props)
	p.Shape = Enum.PartType.Ball
	return p
end

-- upright cylinder standing on `base`
function Kit:pillar(base, height, width, color, material)
	local p = self:part(Vector3.new(height, width, width), CFrame.new(base + Vector3.new(0, height / 2, 0)) * CFrame.Angles(0, 0, math.rad(90)), color, material)
	p.Shape = Enum.PartType.Cylinder
	return p
end

-- square beam from a to b
function Kit:beam(a, b, width, color, material)
	return self:part(Vector3.new(width, width, (b - a).Magnitude), CFrame.lookAt((a + b) / 2, b), color, material)
end

function Kit:bridge(a, b, width, color)
	local count = math.ceil((b - a).Magnitude / 3)
	for i = 0, count do
		local t = i / count
		local sag = math.sin(t * math.pi) * -2
		local at = a:Lerp(b, t) + Vector3.new(0, sag, 0)
		local flatAhead = Vector3.new(b.X, at.Y, b.Z)
		self:part(Vector3.new(width, 0.6, 2.4), CFrame.lookAt(at, flatAhead), color, M.WoodPlanks)
	end
	local side = (b - a):Cross(Vector3.yAxis).Unit * (width / 2)
	for _, s in { side, -side } do
		self:beam(a + s + Vector3.new(0, 3, 0), b + s + Vector3.new(0, 3, 0), 0.4, rgb(150, 120, 80), M.Fabric)
	end
end

-- terrain helpers
function Kit:ground(size, position, material)
	workspace.Terrain:FillBlock(CFrame.new(position + self.origin), size, material)
end

function Kit:mound(position, radius, material)
	workspace.Terrain:FillBall(position + self.origin, radius, material)
end

-- a rope you can grab: hangs from `top`
function Kit:swingRope(top, length)
	self:beam(top, top - Vector3.new(0, length, 0), 0.4, rgb(130, 100, 60), M.Fabric)
	local grip = self:ball(top - Vector3.new(0, length, 0), 2.4, rgb(255, 210, 80), M.Neon)
	grip:SetAttribute("Surface", "Swing")
	return grip
end

function Kit:bouncer(position, width, power, color)
	local pad = self:part(Vector3.new(1.5, width, width), CFrame.new(position) * CFrame.Angles(0, 0, math.rad(90)), color or rgb(230, 70, 90), M.Neon)
	pad.Shape = Enum.PartType.Cylinder
	pad:SetAttribute("Surface", "Bounce")
	pad:SetAttribute("Power", power)
	return pad
end

function Kit:mover(size, position, travel, speed, color, material)
	local p = self:part(size, position, color, material)
	p:SetAttribute("Moving", true)
	table.insert(self.movers, { part = p, base = p.CFrame, travel = travel, speed = speed })
	return p
end

function Kit:orb(position)
	local orb = self:ball(position, 2, rgb(255, 245, 140), M.Neon, { CanCollide = false })
	local light = Instance.new("PointLight")
	light.Color, light.Range = orb.Color, 14
	light.Parent = orb
	table.insert(self.orbs, orb)
end

function Kit:sign(position, text, color)
	local anchor = self:part(Vector3.one, position, color, M.SmoothPlastic, { Transparency = 1, CanCollide = false, CanQuery = false })
	local board = Instance.new("BillboardGui")
	board.Size, board.MaxDistance = UDim2.fromScale(18, 4), 220
	local label = Instance.new("TextLabel")
	label.Size, label.BackgroundTransparency = UDim2.fromScale(1, 1), 1
	label.Font, label.TextScaled, label.Text = Enum.Font.FredokaOne, true, text
	label.TextColor3, label.TextStrokeTransparency = color, 0
	label.Parent = board
	board.Parent = anchor
end

function Kit:portal(position, target, title, color)
	for _, x in { -5, 5 } do
		self:pillar(position + Vector3.new(x, 0, 0), 11, 2, rgb(90, 90, 100), M.Slate)
	end
	self:part(Vector3.new(12, 2, 2), position + Vector3.new(0, 12, 0), rgb(90, 90, 100), M.Slate)
	local field = self:part(Vector3.new(8, 10, 1), position + Vector3.new(0, 5.5, 0), color, M.ForceField, { CanCollide = false })
	self:sign(position + Vector3.new(0, 16, 0), title, color)
	table.insert(self.portals, { part = field, target = target })
end

-- return portal + spawn pad every map gets
function Kit:arrive(position)
	self.spawnPoint = self.origin + position + Vector3.new(0, 5, 0)
	self:part(Vector3.new(14, 1, 14), position, rgb(90, 170, 90), M.Grass)
	self:portal(position + Vector3.new(0, 0, 16), "Lobby", "Back to Plaza", rgb(120, 240, 160))
end

function Kit:trial(startAt, finishAt)
	self.start = self:part(Vector3.new(8, 8, 1), startAt, rgb(80, 220, 255), M.ForceField, { CanCollide = false })
	self:sign(startAt + Vector3.new(0, 7, 0), "Time Trial Start", rgb(80, 220, 255))
	self.finish = self:part(Vector3.new(10, 10, 2), finishAt, rgb(255, 200, 40), M.ForceField, { CanCollide = false })
	self:sign(finishAt + Vector3.new(0, 8, 0), "Finish", rgb(255, 200, 40))
end

-- tall containing walls
function Kit:border(half, height)
	for _, side in { Vector3.xAxis, -Vector3.xAxis, Vector3.zAxis, -Vector3.zAxis } do
		local size = if side.X ~= 0 then Vector3.new(4, height, half * 2) else Vector3.new(half * 2, height, 4)
		self:part(size, side * (half + 2) + Vector3.new(0, height / 2 - 4, 0), rgb(255, 255, 255), M.SmoothPlastic, { Transparency = 1 })
	end
end

return Kit
