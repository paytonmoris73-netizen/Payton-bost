-- Builds every map, and runs portals, orbs, time trials and moving platforms.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Moods = require(ReplicatedStorage.Shared.Moods)
local Remotes = require(ReplicatedStorage.Shared.Remotes)
local Kit = require(script.Parent.Maps.Kit)

local MapManager = {}

MapManager.ORDER = { "Lobby", "Wildwood", "Frostfall", "Canyon", "SkyIslands", "Facility" }
local SPACING = 1500

function MapManager.build(root)
	local maps = {}
	for index, name in MapManager.ORDER do
		local folder = Instance.new("Folder")
		folder.Name = name
		folder.Parent = root
		local origin = Vector3.new((index - 1) * SPACING, 0, 0)
		local map = Kit.new(folder, origin, index)
		require(script.Parent.Maps[name])(map)
		maps[name] = map
	end
	return maps
end

function MapManager.start(validation)
	local root = Instance.new("Folder")
	root.Name = "Maps"
	root.Parent = workspace
	local maps = MapManager.build(root)

	local busy, found, trial = {}, {}, {}

	local function playerFrom(hit)
		local player = Players:GetPlayerFromCharacter(hit.Parent)
		return if player and hit.Name == "HumanoidRootPart" then player else nil
	end

	local function onTouch(part, action)
		part.Touched:Connect(function(hit)
			local player = playerFrom(hit)
			if player then
				action(player)
			end
		end)
	end

	local function travel(player, target)
		if busy[player] then
			return
		end
		busy[player] = true
		local position = maps[target].spawnPoint
		pcall(function()
			player:RequestStreamAroundAsync(position, 5)
		end)
		if player.Character then
			validation.forget(player)
			player.Character:PivotTo(CFrame.new(position))
			player.Character.HumanoidRootPart.AssemblyLinearVelocity = Vector3.zero
			validation.forget(player)
			player:SetAttribute("Zone", target)
			trial[player] = nil
		end
		task.delay(1.5, function()
			busy[player] = nil
		end)
	end

	for name, map in maps do
		for _, portal in map.portals do
			onTouch(portal.part, function(player)
				travel(player, portal.target)
			end)
		end
		for i, orb in map.orbs do
			onTouch(orb, function(player)
				local key = name .. i
				found[player] = found[player] or {}
				if not found[player][key] then
					found[player][key] = true
					local count = 0
					for other in found[player] do
						if string.sub(other, 1, #name) == name then
							count += 1
						end
					end
					Remotes.Notice:FireClient(player, `Secret firefly {count}/{#map.orbs} in {Moods[name].Title}!`)
				end
			end)
		end
		if map.start and map.finish then
			onTouch(map.start, function(player)
				if not trial[player] or os.clock() - trial[player] > 3 then
					Remotes.Notice:FireClient(player, "Time trial started - reach the gold ring!")
				end
				trial[player] = os.clock()
			end)
			onTouch(map.finish, function(player)
				if trial[player] then
					Remotes.Notice:FireClient(player, `Finished in {string.format("%.1f", os.clock() - trial[player])}s!`)
					trial[player] = nil
				end
			end)
		end
	end

	-- moving platforms: the server slides them back and forth
	local clock = 0
	RunService.Heartbeat:Connect(function(dt)
		clock += dt
		for _, map in maps do
			for _, mover in map.movers do
				mover.part.CFrame = mover.base + mover.travel * (0.5 - 0.5 * math.cos(clock * mover.speed))
			end
		end
	end)

	-- fell out of the world: back to this map's spawn
	task.spawn(function()
		while task.wait(0.5) do
			for _, player in Players:GetPlayers() do
				local body = validation.rootOf(player)
				if body and body.Position.Y < -120 then
					busy[player] = nil
					travel(player, player:GetAttribute("Zone") or "Lobby")
				end
			end
		end
	end)

	Players.PlayerRemoving:Connect(function(player)
		busy[player], found[player], trial[player] = nil, nil, nil
	end)
end

return MapManager
